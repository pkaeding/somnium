import * as THREE from 'three';
import { dial, hourLine, hours, shadow, type Local } from '../core/sundial';
import { addScaled, scale, type Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER } from './util';

/** Eye to the middle of the dial: this far over the ground, and this far down. Dial radii. */
const [AWAY, DOWN] = [2.3, 2];
/** Seen a little from one side, so that the slope shows. Degrees. */
export const ASIDE = 28;
const OFF = [AWAY * Math.sin(ASIDE / 57.2958), AWAY * Math.cos(ASIDE / 57.2958)] as const;
type Ink = [number, number, number, number];
/** A flat dial at your feet, on the side toward the pole. Drawn back to front, since it is only seen from above. */
export class SundialLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  lat = 40;
  /** Direction of the Sun: east, north, up. */
  sun: Local = [0, 0, 1];
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private made = '';
  /** Direction from the eye to a point on the dial, along local axes. */
  static at(p: Local, lat: number): Local { return [p[0] + OFF[0], p[1] + (lat < 0 ? -OFF[1] : OFF[1]), p[2] - DOWN]; }
  private build(): void {
    const d = dial(this.lat), pos: number[] = [], ink: number[] = [], clip: number[] = [];
    const tri = (a: Local, b: Local, c: Local, k: Ink, cut = 0) => { for (const p of [a, b, c]) { pos.push(...p); ink.push(...k); clip.push(cut); } };
    const quad = (a: Local, b: Local, c: Local, e: Local, k: Ink, cut = 0) => { tri(a, b, c, k, cut); tri(a, c, e, k, cut); };
    const flat = (a: readonly number[], b: readonly number[], w: number, k: Ink, cut = 0) => { const l = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) || 1, x = (-(b[1]! - a[1]!) / l) * w, y = ((b[0]! - a[0]!) / l) * w; quad([a[0]! + x, a[1]! + y, 0], [a[0]! - x, a[1]! - y, 0], [b[0]! - x, b[1]! - y, 0], [b[0]! + x, b[1]! + y, 0], k, cut); };
    const disc = (r: number, k: Ink) => { for (let i = 0; i < 96; i++) { const [a, b] = [(i / 96) * 6.28319, ((i + 1) / 96) * 6.28319]; tri([0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], [r * Math.cos(b), r * Math.sin(b), 0], k); } };
    disc(1.12, [0.33, 0.30, 0.26, 1]); disc(1.08, [0.80, 0.76, 0.67, 1]); disc(1, [0.30, 0.27, 0.23, 1]); disc(0.99, [0.86, 0.82, 0.73, 1]);
    for (const h of hours(d)) { const [p, q] = hourLine(d, h)!; flat(p, q, h === 12 ? 0.012 : 0.006, [0.2, 0.17, 0.13, 1]); }
    const a = shadow(d.from, this.sun), b = shadow(d.to, this.sun), foot: Local = [d.to[0], d.to[1], 0], dark: Ink = [0.07, 0.07, 0.11, 0.66];
    if (a && b) {
      if (d.raised) flat(a, b, 0.022, dark, 1);
      else { tri(d.from, foot, [b[0], b[1], 0], dark, 1); flat(a, b, 0.012, dark, 1); }
    }
    const [w, bronze, edge]: [number, Ink, Ink] = [0.016, [0.52, 0.36, 0.16, 1], [0.95, 0.76, 0.36, 1]];
    const post = (p: Local) => quad([-w, p[1], 0], [w, p[1], 0], [w, p[1], p[2]], [-w, p[1], p[2]], bronze);
    if (d.raised) { post(d.from); post(d.to); } else tri(d.from, foot, d.to, bronze);
    quad([-w, d.from[1], d.from[2]], [w, d.from[1], d.from[2]], [w, d.to[1], d.to[2]], [-w, d.to[1], d.to[2]], edge);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 4)); g.setAttribute('cut', new THREE.Float32BufferAttribute(clip, 1));
    if (!this.mesh) {
      this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uE: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector3() }, uLight: { value: 1 } },
        vertexShader: 'attribute vec4 ink; attribute float cut; uniform vec3 uE, uN, uU, uAt; varying vec4 vC; varying vec2 vP; varying float vCut; void main() { vC = ink; vP = position.xy; vCut = cut; vec3 p = uAt + uE * position.x + uN * position.y + uU * position.z; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0); }',
        fragmentShader: 'uniform float uLight; varying vec4 vC; varying vec2 vP; varying float vCut; void main() { if (vCut > 0.5 && length(vP) > 1.08) discard; gl_FragColor = vec4(vC.rgb * vC.rgb * uLight, vC.a);\n#include <colorspace_fragment>\n}',
      }));
      this.mesh.frustumCulled = false; this.mesh.renderOrder = ORDER.ground + 1;
      this.object.add(this.mesh);
    } else { this.mesh.geometry.dispose(); this.mesh.geometry = g; }
  }
  update(f: Frame): void {
    this.object.visible = this.visible && f.site !== null;
    if (!this.object.visible) return;
    const key = [this.lat, ...this.sun].map((v) => v.toFixed(4)).join();
    if (key !== this.made) { this.made = key; this.build(); }
    const s = f.site!.state, u = this.mesh!.material.uniforms, set = (k: string, v: Vec3) => (u[k]!.value as THREE.Vector3).set(...v);
    set('uE', s.east); set('uN', s.north); set('uU', s.up);
    set('uAt', addScaled(addScaled(scale(s.north, this.lat < 0 ? -OFF[1] : OFF[1]), s.east, OFF[0]), s.up, -DOWN));
    u.uLight!.value = (0.1 + 0.9 * THREE.MathUtils.smoothstep(this.sun[2], -0.1, 0.3)) * f.arrival;
  }
}
