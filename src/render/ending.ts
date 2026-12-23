import * as THREE from 'three';
import { cast, HOLES } from '../core/ending';
import { LINEUP_AT } from '../core/lineup';
import { ORDER, toRender } from './util';
import type { Frame, Layer, Quality } from './frame';

export const ENDING_AT = LINEUP_AT;
/** Drawn radius of the galaxy, km. */
export const ENDING_KM = 1e6;
const STARS = { low: 12000, medium: 18000, high: 28000 } as const;

/** One galaxy, its neighbours and its black holes, all the way to the end. */
export class EndingLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Power of ten of years from now. */
  log = 8;
  private parts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  constructor(private readonly quality: Quality) {}
  private points(attrs: Record<string, [Float32Array, number]>, vertexShader: string, fragmentShader: string): void {
    const g = new THREE.BufferGeometry();
    for (const [k, [a, n]] of Object.entries(attrs)) g.setAttribute(k, new THREE.BufferAttribute(a, n));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uLog: { value: 8 }, uPx: { value: 1 } }, vertexShader, fragmentShader }));
    p.frustumCulled = false;
    p.renderOrder = ORDER.transparent;
    this.parts.push(p);
    this.object.add(p);
  }
  private build(): void {
    const c = cast(STARS[this.quality]);
    this.points({ position: [c.pos, 3], look: [c.look, 3], leave: [c.leave, 1] }, /* glsl */ `attribute vec3 look; attribute float leave; uniform float uLog, uPx; varying vec4 vC;
      void main() {
        // Around 10^19 to 10^20 years most are thrown out and the rest fall in.
        float go = smoothstep(17.0, 21.0, uLog); vec3 p = position * (leave > 0.0 ? 1.0 + leave * 9.0 * go * go : 1.0 - go);
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        float lit = smoothstep(look.x - 0.02, look.x + 0.02, uLog) * smoothstep(look.y + 0.02, look.y - 0.02, uLog), dead = step(look.y, uLog);
        vec3 hot = look.z < 0.5 ? mix(vec3(1.0, 0.36, 0.16), vec3(1.0, 0.82, 0.55), look.z * 2.0) : mix(vec3(1.0, 0.82, 0.55), vec3(0.62, 0.76, 1.0), look.z * 2.0 - 1.0);
        // Swelling red just before the end.
        float last = lit * smoothstep(look.y - 0.12, look.y, uLog) * step(0.4, look.z);
        vec3 ember = mix(vec3(0.50, 0.55, 0.75), vec3(0.34, 0.12, 0.07), smoothstep(12.0, 15.0, uLog)) * 0.42 * (1.0 - smoothstep(33.0, 39.0, uLog)) * (leave > 0.0 ? 1.0 : 1.0 - go);
        vC = vec4(mix(hot, vec3(1.0, 0.4, 0.2), last) * lit * (0.8 + 1.3 * look.z + last) + ember * dead, 1.0);
        gl_PointSize = uPx * (2.3 + lit * (1.9 * look.z + 3.0 * last));
        gl_Position = projectionMatrix * v; if (dot(vC.rgb, vec3(1.0)) < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`, 'varying vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * smoothstep(1.0, 0.1, r), 1.0); }');
    // The glow of all the stars too small to pick out.
    this.points({ position: [new Float32Array(c.pos.slice(0, 2400)), 3], look: [new Float32Array(c.look.slice(0, 2400)), 3] }, /* glsl */ `attribute vec3 look; uniform float uLog, uPx; varying vec3 vC;
      void main() { float on = 1.0 - smoothstep(11.5, 13.3, uLog); vC = mix(vec3(0.75, 0.80, 1.0), vec3(1.0, 0.45, 0.22), smoothstep(9.3, 11.8, uLog)) * on * (0.03 - 0.01 * smoothstep(9.3, 11.8, uLog)); gl_PointSize = uPx * 46.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); if (on <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      'varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * exp(-r * r * 4.0) * smoothstep(1.0, 0.6, r), 1.0); }');
    // Other galaxies: carried off and reddened until none can be seen.
    const n = 260, pos = new Float32Array(n * 3), tilt = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = 4 + 9 * ((i * 0.618034) % 1); pos.set([r * Math.cos(a) * d, y * d, r * Math.sin(a) * d], i * 3); tilt.set([(i * 1.7) % 3.14, 0.25 + 0.75 * ((i * 0.38) % 1)], i * 2); }
    this.points({ position: [pos, 3], tilt: [tilt, 2] }, /* glsl */ `attribute vec2 tilt; uniform float uLog, uPx; varying float vFade; varying vec2 vT;
      void main() { float a = max(0.0, uLog - 9.6) / 1.6; vFade = 1.0 - smoothstep(0.55, 1.0, a); vT = tilt; vec4 v = modelViewMatrix * vec4(position * (1.0 + 2.0 * a * a), 1.0);
        gl_PointSize = uPx * 13.0 / (1.0 + 2.0 * a); gl_Position = projectionMatrix * v; if (vFade <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      'varying float vFade; varying vec2 vT; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; q = vec2(q.x * cos(vT.x) + q.y * sin(vT.x), (q.y * cos(vT.x) - q.x * sin(vT.x)) / vT.y); float r = length(q); gl_FragColor = vec4(mix(vec3(0.9, 0.3, 0.15), vec3(0.75, 0.78, 0.95), vFade) * exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r) * 0.55 * vFade, 1.0); }');
    // Black holes, ringed so that they can be found. Bigger ring, bigger hole.
    this.points({ position: [new Float32Array(HOLES.flatMap((h) => [...h.pos])), 3], hole: [new Float32Array(HOLES.flatMap((h) => [Math.log10(h.mass), h.gone])), 2] }, /* glsl */ `attribute vec2 hole; uniform float uLog, uPx; varying vec3 vH;
      void main() { float seen = smoothstep(14.0, 16.0, uLog), left = hole.y - uLog, flash = exp(-left * left * 9.0); vH = vec3(seen, left, flash);
        float go = smoothstep(17.0, 21.0, uLog); gl_PointSize = uPx * (13.0 + 2.2 * hole.x) * (left > 0.0 ? 0.35 + 0.65 * min(1.0, left / 2.5) : 0.35) + uPx * 26.0 * flash;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position * (1.0 + 0.4 * go), 1.0); if (seen <= 0.0 || (left < 0.0 && flash < 0.01)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      'varying vec3 vH; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r) * 1.4; float ring = vH.y > 0.0 ? smoothstep(w, 0.0, abs(r - 0.8 + 0.35 * vH.z)) * (1.0 - vH.z) : 0.0; gl_FragColor = vec4(vH.x * (vec3(0.62, 0.58, 0.95) * ring + vec3(0.85, 0.9, 1.0) * vH.z * (exp(-r * r * 22.0) * 1.6 + 0.35 * exp(-r * r * 4.0)) * (1.0 - r)), 1.0); }');
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.parts.length) this.build();
    for (const p of this.parts) {
      p.material.uniforms.uLog!.value = this.log;
      p.material.uniforms.uPx!.value = f.pixelRatio * Math.min(1.3, f.height / 800);
      p.position.copy(toRender(ENDING_AT, f.eye));
      p.scale.setScalar(ENDING_KM);
    }
  }
}
