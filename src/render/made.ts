import * as THREE from 'three';
import { DOTS, dice, dotsFor, SOURCES, type Count } from '../core/made';
import { KM_PER_AU } from '../core/units';
import type { Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER, skyMaterial, toRender } from './util';

/** Stage size: kilometres of space per metre of person. */
export const STAGE = 1e6;

/** A person drawn in dots, each flying in from the kind of star that made it. */
export class MadeLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  at: Vec3 = [0, 0, 0];
  count: Count = 'weight';
  /** Element to light up, or -1 for all. */
  only = -1;
  /** 0: every dot still where it was made. 1: a person. */
  gather = 1;
  /** Where the sources stand, metres from the feet. The first is unused: the Big Bang was everywhere. */
  sources: Vec3[] = SOURCES.map(() => [0, 0, 0]);
  private pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private made = '';

  private build(): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.BufferGeometry();
    const attr = (name: string, n: number) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array((DOTS + 1) * n), n));
    attr('position', 3); attr('seed', 4); attr('what', 2);
    const rnd = dice(97);
    const seed = g.getAttribute('seed');
    for (let i = 0; i <= DOTS; i++) seed.setXYZW(i, rnd(), rnd(), rnd(), rnd());
    const m = new THREE.Points(g, skyMaterial({
      uniforms: { uFeet: { value: new THREE.Vector3() }, uFrom: { value: SOURCES.map(() => new THREE.Vector3()) }, uColor: { value: SOURCES.map((s) => new THREE.Color(s.color)) }, uGather: { value: 1 }, uOnly: { value: -1 }, uPx: { value: 1 }, uScale: { value: 1 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec4 seed; attribute vec2 what; uniform vec3 uFeet, uFrom[5], uColor[5]; uniform float uGather, uOnly, uPx, uScale, uTime; varying vec4 vC;
        void main() {
          int s = int(what.y + 0.5);
          float a = seed.x * 6.2832, c = 2.0 * seed.y - 1.0;
          vec3 way = vec3(sqrt(1.0 - c * c) * vec2(cos(a), sin(a)), c).xzy;
          // From all around for the Big Bang, from one place for the rest.
          vec3 from = s == 0 ? vec3(0.0, 0.9, 0.0) + way * (3.0 + 2.5 * seed.z) : uFrom[s] + way * 0.3 * pow(seed.z, 0.4);
          float t = smoothstep(0.0, 1.0, clamp((uGather - 0.55 * seed.w) / 0.45, 0.0, 1.0));
          vec3 p = mix(from, position, t) + way.yzx * 0.35 * sin(3.1416 * t) + way * 0.004 * sin(uTime * 1.5 + a * 9.0);
          vec3 rel = uFeet + p * ${STAGE.toFixed(1)}; float d = length(rel);
          bool all = uOnly < -0.5, lit = all || abs(what.x - uOnly) < 0.5, spare = gl_VertexID == ${DOTS};
          float px = ${STAGE.toFixed(1)} * (spare ? 0.05 : lit && !all ? 0.017 : 0.0135) / (d * uPx);
          vC = vec4(uColor[s], spare ? 1.0 : lit ? (all ? 0.55 : 0.9) : 0.07);
          gl_PointSize = clamp(px, 1.6, 60.0) * uScale;
          gl_Position = (spare && !lit) || (spare && all) || what.x < -0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: 'varying vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), 0.35 * exp(-r * r * 9.0)), vC.a * (1.0 - r * r)); }',
    }));
    m.frustumCulled = false;
    m.renderOrder = ORDER.dots;
    this.object.add(m);
    return m;
  }
  /** The spare dot at the end stands in for an element too rare to have one of its own. */
  spare: { at: Vec3; element: number; source: number } | null = null;
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    this.pts ??= this.build();
    const key = `${this.count}${this.spare?.element}`;
    if (key !== this.made) {
      this.made = key;
      const pos = this.pts.geometry.getAttribute('position'), what = this.pts.geometry.getAttribute('what');
      dotsFor(this.count).forEach((d, i) => { pos.setXYZ(i, ...d.at); what.setXY(i, d.element, d.source); });
      if (this.spare) pos.setXYZ(DOTS, ...this.spare.at);
      what.setXY(DOTS, this.spare?.element ?? -1, this.spare?.source ?? 0);
      pos.needsUpdate = what.needsUpdate = true;
    }
    const u = this.pts.material.uniforms;
    toRender(this.at, f.eye, u.uFeet!.value as THREE.Vector3);
    this.sources.forEach((s, i) => (u.uFrom!.value as THREE.Vector3[])[i]!.set(...s));
    u.uGather!.value = this.gather;
    u.uOnly!.value = this.only;
    u.uPx!.value = f.radPerPx;
    u.uScale!.value = f.pixelRatio;
    u.uTime!.value = f.t;
  }
}
export const onStage = (at: Vec3, m: Vec3): Vec3 => [at[0] + (m[0] * STAGE) / KM_PER_AU, at[1] + (m[1] * STAGE) / KM_PER_AU, at[2] + (m[2] * STAGE) / KM_PER_AU];
