import * as THREE from 'three';
import { activity, cometState, grainPos, type Comet, type Grain } from '../core/comets';
import { rng } from '../core/galaxy';
import { KM_PER_AU } from '../core/units';
import { addScaled, cross, len, norm, perpendicular, type Vec3 } from '../core/vec';
import type { Frame, Layer, Quality } from './frame';
import { ORDER } from './util';

const COUNT = { low: 500, medium: 900, high: 1500 } as const;
/** Oldest dust followed, days. */
const OLDEST = 60;

/** One comet: a glowing head, a straight blue tail of gas, and a bent yellow one of dust. True size throughout. */
export class CometLayer implements Layer {
  readonly object = new THREE.Group();
  comet: Comet | null = null;
  gas = true;
  dust = true;
  /** Length of the gas tail now, AU. */
  tail = 0;
  private readonly grains: (Grain & { side: Vec3; size: number })[];
  private readonly nGas: number;
  private readonly pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private key = '';
  private readonly world: Vec3[] = [];
  constructor(quality: Quality) {
    const r = rng(17);
    this.grains = Array.from({ length: COUNT[quality] }, () => {
      const z = 2 * r() - 1;
      const a = 2 * Math.PI * r();
      const s = Math.sqrt(1 - z * z) * r();
      // Fine dust is pushed hardest. Most of what we see is a mixture leaning toward middling grains.
      return { beta: 0.03 + 0.75 * r() ** 1.6, age: OLDEST * r() ** 1.7, side: [s * Math.cos(a), z * r(), s * Math.sin(a)] as Vec3, size: 0.6 + 0.8 * r() };
    });
    this.nGas = Math.round(COUNT[quality] * 0.6);
    const n = this.grains.length + this.nGas + 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uPx: { value: 1 }, uScale: { value: 1 }, uGain: { value: 1 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute vec2 look; attribute vec3 color; uniform float uPx, uScale, uGain; varying vec4 vC;
        void main() {
          float px = 2.0 * look.x / max(length(position), 1.0) / uPx, size = clamp(px, 1.5, 400.0);
          // A sprite too small to draw at its size gets fainter instead.
          vC = vec4(color, look.y * uGain * min(1.0, px * px / 2.25));
          gl_PointSize = size * uScale; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
          if (vC.a <= 0.0005) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec4 vC;
        void main() {
          #include <logdepthbuf_fragment>
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vC.rgb, vC.a * exp(-3.5 * r * r) * smoothstep(1.0, 0.6, r));
        }`,
    }));
    this.pts.frustumCulled = false;
    this.pts.renderOrder = ORDER.transparent + 2;
    this.object.add(this.pts);
  }
  position(ms: number): Vec3 | null { return this.comet ? cometState(this.comet, ms).r : null; }

  private rebuild(f: Frame): void {
    const c = this.comet!;
    const { r } = cometState(c, f.ms);
    const d = len(r);
    const act = activity(d);
    const out = norm(r);
    const sx = perpendicular(out);
    const sy = cross(out, sx);
    this.tail = this.gas ? 0.75 * Math.sqrt(act * c.bright) : 0;
    const look = this.pts.geometry.getAttribute('look') as THREE.BufferAttribute;
    const color = this.pts.geometry.getAttribute('color') as THREE.BufferAttribute;
    this.world.length = 0;
    const put = (p: Vec3, size: number, alpha: number, col: Vec3) => {
      const i = this.world.length;
      this.world.push(p);
      look.setXY(i, size * KM_PER_AU, alpha);
      color.setXYZ(i, ...col);
    };
    // Head: a wide greenish haze and a bright middle.
    put(r, 0.012, 0.55 * act, [0.55, 0.95, 0.75]);
    put(r, 0.0035, Math.min(1, 1.6 * act + 0.04), [1, 0.97, 0.88]);
    const k = 500 / this.grains.length;
    for (const g of this.grains) {
      const then = this.dust ? activity(len(cometState(c, f.ms - g.age * 86400000).r)) * c.bright : 0;
      const spread = 0.0015 + 0.0009 * g.age;
      const p = then > 1e-3 ? addScaled(grainPos(c, f.ms, g), g.side, spread * 1.6) : r;
      put(p, (0.005 + 0.0021 * g.age) * g.size, then > 1e-3 ? (0.17 * k * then) / (1 + g.age * 0.13) : 0, [1, 0.86, 0.6]);
    }
    const rand = rng(5);
    for (let i = 0; i < this.nGas; i++) {
      const s = rand() ** 1.4;
      const a = rand() * 2 * Math.PI;
      // Thin streamers: a few fixed directions fanning out slightly.
      const ray = Math.floor(rand() * 7) * 0.9;
      const w = 0.003 + 0.045 * s * (0.35 + 0.65 * Math.abs(Math.sin(ray * 2.3)));
      const p = addScaled(addScaled(addScaled(r, out, s * this.tail), sx, w * Math.cos(ray) + 0.003 * Math.cos(a)), sy, w * Math.sin(ray) + 0.003 * Math.sin(a));
      put(p, 0.007 + 0.03 * s, this.gas ? 0.085 * k * act * (1 - s) ** 1.2 : 0, [0.35, 0.6, 1]);
    }
    look.needsUpdate = color.needsUpdate = true;
  }
  update(f: Frame): void {
    this.object.visible = this.comet !== null && f.sunDist < 3000;
    if (!this.comet || !this.object.visible) return;
    const key = `${this.comet.id},${f.ms},${this.gas},${this.dust}`;
    if (key !== this.key) { this.rebuild(f); this.key = key; }
    const pos = this.pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.world.forEach((p, i) => pos.setXYZ(i, (p[0] - f.eye[0]) * KM_PER_AU, (p[1] - f.eye[1]) * KM_PER_AU, (p[2] - f.eye[2]) * KM_PER_AU));
    pos.needsUpdate = true;
    const u = this.pts.material.uniforms;
    u.uPx!.value = f.radPerPx;
    u.uScale!.value = f.pixelRatio;
    // By day or in twilight it is lost in the bright sky.
    u.uGain!.value = f.view.mode === 'surface' ? 0.34 * Math.min(1.6, this.comet.bright) * THREE.MathUtils.smoothstep(f.limitMag, 1, 5.5) : 1;
  }
}
