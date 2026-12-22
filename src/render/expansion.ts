import * as THREE from 'three';
import { PLACES, spread, unpackGalaxies, type GalaxyMap } from '../core/expansion';
import { GAL_AXES_WORLD } from '../core/frames';
import { AU_PER_LY } from '../core/units';
import { addScaled, scale, sub, type Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import type { Label } from './labels';
import { ORDER, skyMaterial } from './util';

export const AU_PER_MLY = AU_PER_LY * 1e6;
export const RULER_MLY = [200, 400, 600] as const;
const mly = (p: Vec3): Vec3 => scale(p, 1 / AU_PER_MLY);
const [GX, GY] = GAL_AXES_WORLD;
const ringPoint = (c: Vec3, r: number, turn: number): Vec3 => addScaled(addScaled(c, GX, r * Math.cos(turn)), GY, r * Math.sin(turn));

/** Every galaxy of a real survey, which can be spread apart or drawn together about any one of them. */
export class ExpansionLayer implements Layer {
  readonly object = new THREE.Group();
  settled = true;
  visible = false;
  names = true;
  /** Size of the universe compared with now. */
  scale = 1;
  /** The place that is held still, Mly. */
  centre: Vec3 = [0, 0, 0];
  map: GalaxyMap | null = null;
  private loading = false;
  private dots: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private trails: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private readonly rings: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor() {
    const pts: number[] = [];
    const N = 180;
    for (const r of RULER_MLY) for (let i = 0; i < N; i++) for (const k of [i, i + 1]) pts.push(...ringPoint([0, 0, 0], r, (k / N) * 2 * Math.PI));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.rings = new THREE.LineSegments(g, skyMaterial({
      uniforms: { uFrom: { value: new THREE.Vector3() } },
      vertexShader: 'uniform vec3 uFrom; void main() { gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position + uFrom), 1.0); }',
      fragmentShader: 'void main() { gl_FragColor = vec4(0.94, 0.76, 0.35, 0.4); }',
    }));
    this.add(this.rings, 0);
  }
  private add(o: THREE.Object3D, up: number): void { o.frustumCulled = false; o.renderOrder = ORDER.skyLines + up; this.object.add(o); }

  /** The survey is only fetched by those who visit. */
  async load(): Promise<void> {
    if (this.map || this.loading) return;
    this.loading = true;
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}data/galaxies.bin`);
      if (!r.ok) throw new Error(`Could not load the galaxies (${r.status})`);
      this.build(unpackGalaxies(await r.arrayBuffer()));
    } finally { this.loading = false; }
  }
  private build(map: GalaxyMap): void {
    this.map = map;
    // Position now, relative to the centre, spread by uA. `late` draws the far end of a trail.
    const place = /* glsl */ `
      uniform vec3 uCentre, uFrom; uniform float uA, uDim; varying vec4 vC;
      vec3 spread(vec3 p, float a) { return (p - uCentre) * a + uFrom; }
      // Slow is blue-white, fast is orange-red, as seen from the centre.
      vec3 tint(vec3 p) { float v = clamp(distance(p, uCentre) / 700.0, 0.0, 1.0); return v < 0.45 ? mix(vec3(0.72, 0.85, 1.0), vec3(1.0, 0.92, 0.72), v / 0.45) : mix(vec3(1.0, 0.92, 0.72), vec3(1.0, 0.42, 0.26), (v - 0.45) / 0.55); }`;
    const uniforms = () => ({ uCentre: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uA: { value: 1 }, uDim: { value: 1 }, uScale: { value: 1 } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(map.pos, 3));
    g.setAttribute('lum', new THREE.BufferAttribute(map.lum, 1));
    this.dots = new THREE.Points(g, skyMaterial({
      uniforms: uniforms(),
      vertexShader: /* glsl */ `attribute float lum; uniform float uScale; ${place}
        void main() {
          vec3 rel = spread(position, uA); float d = max(length(rel), 1e-3), big = clamp(lum - 9.5, 0.0, 2.2);
          vC = vec4(tint(position), uDim * clamp(0.28 + 0.26 * big, 0.0, 1.0));
          gl_PointSize = uScale * clamp((1.1 + 0.55 * big) * clamp(700.0 / d, 0.8, 5.0), 1.0, 9.0);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0)); }',
    }));
    const pts: number[] = [];
    const end: number[] = [];
    for (let i = 0; i < map.count; i += 11) for (const e of [0, 1]) { pts.push(map.pos[i * 3]!, map.pos[i * 3 + 1]!, map.pos[i * 3 + 2]!); end.push(e); }
    const t = new THREE.BufferGeometry();
    t.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    t.setAttribute('late', new THREE.Float32BufferAttribute(end, 1));
    this.trails = new THREE.LineSegments(t, skyMaterial({
      uniforms: uniforms(),
      vertexShader: `attribute float late; ${place}
        void main() { vC = vec4(tint(position), uDim * (0.05 + 0.4 * late)); gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * spread(position, mix(1.0, uA, late)), 1.0); }`,
      fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vC; }',
    }));
    this.add(this.trails, 1);
    this.add(this.dots, 2);
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    this.settled = !this.visible || !!this.map;
    if (!this.visible) return;
    const from = sub(this.centre, mly(f.eye));
    for (const o of [this.rings, this.trails, this.dots]) {
      if (!o) continue;
      const u = o.material.uniforms;
      (u.uFrom!.value as THREE.Vector3).set(...from);
      if (!u.uA) continue;
      u.uA.value = this.scale;
      (u.uCentre!.value as THREE.Vector3).set(...this.centre);
      u.uScale!.value = f.pixelRatio;
      // The same number of dots in a smaller space would run together.
      u.uDim!.value = Math.min(1, Math.max(0.35, (Math.min(f.width, f.height) / 800) ** 1.4));
    }
    if (this.trails) this.trails.visible = Math.abs(this.scale - 1) > 0.002;
  }
  labels(f: Frame): Label[] {
    if (!this.visible || !this.names) return [];
    const eye = mly(f.eye);
    // Not a void: say so where people will wonder about it. Just beside the plane, so as not to sit on the rings.
    const gap = spread(ringPoint([0, 0, 0], 300, 0.46), this.centre, this.scale);
    return [
      { key: 'ex-gap', text: 'Hidden behind our own Milky Way', dir: sub(gap, eye), kind: 'place', priority: 95 },
      ...PLACES.map((p): Label => ({ key: `ex-${p.id}`, text: p.name, dir: sub(spread(p.pos, this.centre, this.scale), eye), kind: p.id === 'home' ? 'place' : 'deep', priority: p.id === 'home' ? 99 : 90, offset: 8 })),
      ...RULER_MLY.map((r): Label => ({ key: `ex-r${r}`, text: `${r} million light-years`, dir: sub(ringPoint(this.centre, r, 3.6), eye), kind: 'line', priority: 70 })),
    ];
  }
}
