import * as THREE from 'three';
import { GAL_AXES_WORLD, galactocentricToWorld } from '../core/frames';
import { AU_PER_KPC, AU_PER_LY } from '../core/units';
import { addScaled, dot, len, scale, sub, type Vec3 } from '../core/vec';
import type { TargetRef } from '../core/view';
import { DEEP, deepTarget } from '../data/deepsky';
import { BIG_ONES, SMALL_GALAXIES, smallTarget, type Family } from '../data/localgroup';
import type { Frame, Layer } from './frame';
import type { Label } from './labels';
import { ORDER, skyMaterial } from './util';

export const FAMILY_COLOR: Record<Family, string> = { mw: '#f0c15a', m31: '#6fb4ff', free: '#f2f4fa' };
/** Rings round home, in millions of light-years. */
export const RINGS_MLY = [0.5, 1, 2, 3, 4] as const;
const FAMILIES: Family[] = ['mw', 'm31', 'free'];
const HOME = galactocentricToWorld([0, 0, 0]);
const [GX, GY, GZ] = GAL_AXES_WORLD;
const kpc = (p: Vec3): Vec3 => scale(p, 1 / AU_PER_KPC);
const flat = (p: Vec3): Vec3 => addScaled(p, GZ, -dot(sub(p, HOME), GZ));
const all = [
  ...SMALL_GALAXIES.map((s) => ({ ...s, target: smallTarget(s), big: false })),
  ...BIG_ONES.map((b) => ({ ...b, name: DEEP(b.id).name, mag: DEEP(b.id).mag, type: 'big', halfLy: DEEP(b.id).sizeLy / 4, target: deepTarget(DEEP(b.id)), big: true })),
];

/** The small galaxies around us, with a flat grid and stems to show where each one hangs in space. */
export class LocalGroupLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  guides = true;
  families = true;
  names = true;
  /** Light-years; farther ones are dimmed. */
  reach = Infinity;
  /** Dim every other family. */
  focus: Family | null = null;
  private readonly dots: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly lines: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor() {
    const g = new THREE.BufferGeometry();
    const col = (f: Family) => new THREE.Color(FAMILY_COLOR[f]).toArray();
    g.setAttribute('position', new THREE.Float32BufferAttribute(all.flatMap((s) => [...kpc(s.pos)]), 3));
    g.setAttribute('family', new THREE.Float32BufferAttribute(all.flatMap((s) => col(s.family)), 3));
    g.setAttribute('fam', new THREE.Float32BufferAttribute(all.map((s) => FAMILIES.indexOf(s.family)), 1));
    g.setAttribute('own', new THREE.Float32BufferAttribute(all.flatMap((s) => (s.type === 'irr' ? [0.62, 0.76, 1] : [1, 0.85, 0.66])), 3));
    // half-light radius in kpc, distance from us in light-years, 1 if it has a portrait already, brightness
    g.setAttribute('info', new THREE.Float32BufferAttribute(all.flatMap((s) => [(s.halfLy * AU_PER_LY) / AU_PER_KPC, s.distLy, s.big ? 1 : 0, 'suns' in s ? Math.log10(s.suns) : 9]), 4));
    this.dots = new THREE.Points(g, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uReach: { value: 1e9 }, uFocus: { value: -1 }, uOnly: { value: 0 }, uSolo: { value: new THREE.Vector3() }, uPx: { value: 1 }, uScale: { value: 1 }, uFamilies: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 family, own; attribute vec4 info; attribute float fam; uniform vec3 uEye, uSolo; uniform float uOnly, uReach, uFocus, uPx, uScale, uFamilies; varying vec4 vC; varying float vSize, vGlow;
        void main() {
          vec3 rel = position - uEye; float d = max(length(rel), 1e-6);
          float body = 6.0 * info.x / d / uPx, mark = 3.0 + 0.9 * clamp(info.w - 3.0, 0.0, 6.0);
          vGlow = smoothstep(mark, mark * 4.0, body); vSize = min(max(body, mark), 900.0);
          // A portrait does the job of a marker once it is big enough to see.
          float a = info.z > 0.5 ? 1.0 - smoothstep(8.0, 20.0, body) : 1.0;
          vC = vec4(mix(own, family, uFamilies * (1.0 - vGlow)), a * mix(0.95, 0.5, vGlow) * (info.y <= uReach && (uFocus < 0.0 || abs(fam - uFocus) < 0.5) ? 1.0 : 0.13));
          if (uOnly > 0.5 && distance(position, uSolo) > 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          gl_PointSize = vSize * uScale; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vC; varying float vSize, vGlow;
        float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        void main() {
          vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
          float edge = smoothstep(1.0, 0.7, r), mark = smoothstep(1.0, 0.55, r), glow = exp(-5.0 * r * r) * edge;
          // Close up, break the glow into specks of light.
          vec2 cell = gl_PointCoord * min(vSize, 900.0) / 3.0; float s = h(floor(cell)), in_ = length(fract(cell) - 0.5);
          float speck = step(1.0 - 0.45 * glow, s) * smoothstep(0.5, 0.1, in_) * smoothstep(80.0, 300.0, vSize);
          gl_FragColor = vec4(vC.rgb, vC.a * mix(mark, glow * 0.7 + speck * 0.6, vGlow));
          #include <colorspace_fragment>
        }`,
    }));
    const pts: number[] = [];
    const own: number[] = [];
    const seg = (a: Vec3, b: Vec3, ly: number, fam = -1) => { pts.push(...kpc(a), ...kpc(b)); own.push(ly, fam, ly, fam); };
    for (const s of all) if (len(sub(s.pos, HOME)) > 25 * AU_PER_KPC) seg(s.pos, flat(s.pos), s.distLy, FAMILIES.indexOf(s.family));
    const N = 160;
    for (const m of RINGS_MLY) for (let i = 0; i < N; i++) seg(ringPoint(m, (i / N) * 360), ringPoint(m, ((i + 1) / N) * 360), -1);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lg.setAttribute('ly', new THREE.Float32BufferAttribute(own, 2));
    this.lines = new THREE.LineSegments(lg, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uReach: { value: 1e9 }, uFocus: { value: -1 } },
      vertexShader: `attribute vec2 ly; uniform vec3 uEye; uniform float uReach, uFocus; varying float vA;
        void main() { vA = ly.x < 0.0 ? 0.3 : ly.x <= uReach && (uFocus < 0.0 || abs(ly.y - uFocus) < 0.5) ? 0.28 : 0.04; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position - uEye), 1.0); }`,
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(0.55, 0.68, 1.0, vA); }',
    }));
    for (const o of [this.lines, this.dots]) { o.frustumCulled = false; o.renderOrder = ORDER.skyLines; this.object.add(o); }
  }
  update(f: Frame): void {
    // Away from its own scene, show only the galaxy being visited.
    const goal = !this.visible && f.view.mode === 'orbit' && f.view.target.kind === 'point' ? f.view.target.name : null;
    const solo = goal === null ? undefined : all.find((s) => !s.big && s.name === goal);
    this.object.visible = f.view.mode === 'orbit' && f.options.deepSky && (this.visible || !!solo);
    if (!this.object.visible) return;
    const du = this.dots.material.uniforms;
    du.uOnly!.value = solo ? 1 : 0;
    if (solo) (du.uSolo!.value as THREE.Vector3).set(...kpc(solo.pos));
    // The rings are centred on home, so they say nothing about Andromeda's companions.
    this.lines.visible = this.visible && this.guides && this.focus !== 'm31';
    for (const o of [this.dots, this.lines]) {
      const u = o.material.uniforms;
      (u.uEye!.value as THREE.Vector3).set(...kpc(f.eye));
      u.uReach!.value = this.visible ? this.reach : 1e9;
      u.uFocus!.value = this.visible && this.focus ? FAMILIES.indexOf(this.focus) : -1;
      if (u.uPx) { u.uPx.value = f.radPerPx; u.uScale!.value = f.pixelRatio; u.uFamilies!.value = this.families ? 1 : 0; }
    }
  }
  labels(f: Frame, pick: (t: TargetRef) => void): Label[] {
    if (!this.visible || !this.object.visible) return [];
    const out: Label[] = [];
    for (const s of all) {
      if (s.distLy > this.reach || (this.focus && s.family !== this.focus)) continue;
      const dir = sub(s.pos, f.eye);
      const px = (s.halfLy * AU_PER_LY) / len(dir) / f.radPerPx;
      if ((!this.names && !s.big) || px > f.height * 0.2) continue;
      out.push({ key: `lg-${s.name}`, text: s.name, dir, kind: 'deep', priority: s.big ? 96 : 80 - 2 * s.mag, offset: Math.max(7, Math.min(90, px * 1.2)), onPick: () => pick(s.target) });
    }
    if (this.lines.visible) for (const m of RINGS_MLY) {
      out.push({ key: `ring-${m}`, text: m === 0.5 ? '500,000 light-years' : `${m} million light-years`, dir: sub(ringPoint(m, 200), f.eye), kind: 'line', priority: 85 });
    }
    return out;
  }
  pick(off: (d: Vec3) => number, eye: Vec3): TargetRef | null {
    if (!this.visible || !this.object.visible) return null;
    let best: TargetRef | null = null;
    let score = 14;
    for (const s of all) { const d = off(sub(s.pos, eye)); if (d < score) { score = d; best = s.target; } }
    return best;
  }
}
function ringPoint(mly: number, deg: number): Vec3 {
  const r = mly * 1e6 * AU_PER_LY;
  const a = (deg * Math.PI) / 180;
  return addScaled(addScaled(HOME, GX, r * Math.cos(a)), GY, r * Math.sin(a));
}
