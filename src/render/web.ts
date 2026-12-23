import * as THREE from 'three';
import { growth, KELVIN, seeds, sizeAt } from '../core/seeds';
import { LINEUP_AT } from '../core/lineup';
import type { Frame, Layer, Quality } from './frame';
import { ORDER, toRender } from './util';

export const WEB_AT = LINEUP_AT;
/** Drawn side of the box, km. A box of universe has no size that would fit here. */
export const WEB_KM = 1e6;
const POINTS = { low: 56, medium: 68, high: 84 } as const;
/** Only a slice is shown, this share of the box thick, or the threads would hide one another. */
const SLICE = 0.3;

/** A box of universe: points that start on an even grid and drift into threads and knots. */
export class WebLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Billions of years after the start. */
  age = 13.79;
  private dots: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  constructor(private readonly quality: Quality) {}
  private build(): void {
    const n = POINTS[this.quality], s = seeds(n), g = new THREE.BufferGeometry(), home = new Float32Array(n ** 3 * 3);
    // Nudged off the grid at random, or its rows would show as lines and rings.
    let r = 12345;
    const nudge = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 2 ** 24; };
    for (let i = 0; i < n ** 3; i++) { home[i * 3] = (Math.floor(i / (n * n)) + nudge()) / n; home[i * 3 + 1] = ((Math.floor(i / n) % n) + nudge()) / n; home[i * 3 + 2] = ((i % n) + nudge()) / n; }
    g.setAttribute('position', new THREE.BufferAttribute(home, 3));
    g.setAttribute('drift', new THREE.BufferAttribute(s.drift, 3));
    g.setAttribute('crowd', new THREE.BufferAttribute(s.crowd, 1));
    this.dots = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uGrown: { value: 1 }, uGlow: { value: 0 }, uHot: { value: new THREE.Color() }, uLit: { value: 1 }, uSize: { value: 1 } },
      vertexShader: /* glsl */ `attribute vec3 drift; attribute float crowd; uniform float uGrown, uGlow, uLit, uSize; uniform vec3 uHot; varying vec4 vC;
        void main() {
          vec3 p = fract(position + drift * uGrown) - 0.5;
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          float c = crowd * uGrown, full = smoothstep(0.5, 2.6, c);
          vec3 dark = mix(vec3(0.10, 0.14, 0.34), vec3(0.42, 0.40, 0.72), smoothstep(-1.2, 0.9, c));
          vC = vec4(mix(dark * 0.55, mix(dark, vec3(1.0, 0.82, 0.55), full) * (0.8 + 1.1 * full), uLit) * (1.0 - uGlow) + uHot * uGlow, 1.0);
          // Fade at the faces, so that points do not blink as they leave one side and come back at the other.
          vec3 e = smoothstep(0.5, 0.44, abs(p)); vC.a = e.x * e.z * smoothstep(${(SLICE / 2).toFixed(3)}, ${(SLICE / 2.6).toFixed(3)}, abs(p.y));
          if (vC.a <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          gl_PointSize = clamp(uSize * (1.0 + 0.5 * full * uLit) * ${(WEB_KM * 1.6).toExponential()} / -v.z, 1.0, 14.0);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: 'varying vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb * vC.a * smoothstep(1.0, 0.15, r) * 0.32, 1.0); }',
    }));
    this.dots.frustumCulled = false;
    this.dots.renderOrder = ORDER.transparent;
    this.object.add(this.dots);
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.dots) this.build();
    const u = this.dots!.material.uniforms, a = sizeAt(this.age), t = KELVIN / a;
    u.uGrown!.value = growth(a);
    // The gas glows like a hot stove, cools until nothing shows, and later the first stars light up.
    u.uGlow!.value = 0.95 * Math.min(1, Math.max(0, (t - 700) / 2300)) ** 1.5;
    (u.uHot!.value as THREE.Color).setRGB(1, Math.min(0.62, Math.max(0.12, (t - 500) / 4600)), Math.min(0.3, Math.max(0.02, (t - 1500) / 7000)));
    u.uLit!.value = Math.min(1, Math.max(0, (this.age - 0.15) / 0.9)) ** 0.6;
    u.uSize!.value = (3.4 * f.height * 40) / (900 * POINTS[this.quality]);
    this.dots!.position.copy(toRender(WEB_AT, f.eye));
    this.dots!.scale.setScalar(WEB_KM);
  }
}
