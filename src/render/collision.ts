import * as THREE from 'three';
import { centre, type Future } from '../core/collision';
import { galToWorld, SUN_GC, worldToGal } from '../core/frames';
import { FRAME, FRAMES, OWNER, STARS, Stars } from '../core/tidal';
import { AU_PER_KPC } from '../core/units';
import { scale, sub, type Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER, skyMaterial } from './util';

export const GALAXY_COLORS = ['#ffc87a', '#86b4ff', '#c3a2ff', '#8fe6bd'] as const;

/** The Milky Way, Andromeda and two companions as clouds of stars, at any time in one possible future. */
export class CollisionLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Million years from now. */
  t = 0;
  future: Future | null = null;
  private stars: Stars | null = null;
  private pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private shown = -1;

  show(f: Future): void {
    this.future = f;
    (this.stars ??= new Stars()).begin(f);
    this.shown = -1;
  }
  /** As far ahead as the stars have been worked out. */
  get reach(): number { return this.stars ? (this.stars.ready - 1) * FRAME : 0; }
  get settled(): boolean { return !this.visible || !this.stars || this.stars.ready >= FRAMES || this.reach >= this.t + 2 * FRAME; }
  /** From kpc about the shared centre of mass to the world. Today the Milky Way sits where it really is. */
  toWorld(p: Vec3): Vec3 {
    const home = centre(this.future!, 0, 0);
    return scale(galToWorld([p[0] - home[0] - SUN_GC[0], p[1] - home[1] - SUN_GC[1], p[2] - home[2] - SUN_GC[2]]), AU_PER_KPC);
  }
  private build(): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const g = new THREE.BufferGeometry();
    for (const k of ['a', 'position', 'c', 'd']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(STARS * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('owner', new THREE.BufferAttribute(Float32Array.from(OWNER), 1));
    const m = new THREE.Points(g, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uCol: { value: GALAXY_COLORS.map((c) => new THREE.Color(c)) }, uX: { value: new THREE.Matrix3() }, uW: { value: 0 }, uPx: { value: 1 }, uScale: { value: 1 } },
      // Four moments in a row give a smooth curve between the middle two.
      vertexShader: /* glsl */ `
        attribute vec3 a, c, d; attribute float owner; uniform vec3 uEye, uCol[4]; uniform mat3 uX; uniform float uW, uPx, uScale; varying vec4 vC;
        void main() {
          vec3 b = position, p = 0.5 * (2.0 * b + (c - a) * uW + (2.0 * a - 5.0 * b + 4.0 * c - d) * uW * uW + (3.0 * b - a - 3.0 * c + d) * uW * uW * uW);
          vec3 rel = p - uEye; float r = max(length(rel), 1e-3), px = 1.1 / (r * uPx);
          vC = vec4(uCol[int(owner + 0.5)], 0.34 * clamp(0.35 + px / 6.0, 0.0, 1.0) * smoothstep(0.0, 1.0, 12.0 / px));
          gl_PointSize = clamp(px * 2.0, 2.4, 44.0) * uScale;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (uX * (rel / r)), 1.0);
        }`,
      fragmentShader: 'varying vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), 0.3 * exp(-r * r * 12.0)), vC.a * (0.55 * exp(-r * r * 14.0) + 0.45 * (1.0 - r) * (1.0 - r)) * 1.8); }',
    }));
    m.frustumCulled = false;
    m.renderOrder = ORDER.dots;
    (m.material.uniforms.uX!.value as THREE.Matrix3).set(...columns());
    this.object.add(m);
    return m;
  }
  update(f: Frame): void {
    this.object.visible = this.visible && !!this.future;
    if (!this.object.visible) return;
    // All of it takes under half a second. Do more at a time if waiting for it, or if frames are slow anyway.
    this.stars!.advance(this.t > this.reach || f.dt > 0.05 ? 60 : 9);
    this.pts ??= this.build();
    const u = this.pts.material.uniforms;
    const at = Math.min(this.t, this.reach) / FRAME, i = Math.max(0, Math.min(this.stars!.ready - 2, Math.floor(at)));
    if (i !== this.shown || this.stars!.ready < 4) {
      this.shown = i;
      for (const [k, off] of [['a', -1], ['position', 0], ['c', 1], ['d', 2]] as const) {
        const j = Math.max(0, Math.min(this.stars!.ready - 1, i + off)), b = this.pts.geometry.getAttribute(k) as THREE.BufferAttribute;
        (b.array as Float32Array).set(this.stars!.frames.subarray(j * STARS * 3, (j + 1) * STARS * 3));
        b.needsUpdate = true;
      }
      // The last of the four may not have been ready yet; look again next frame.
      if (i + 2 > this.stars!.ready - 1 && this.stars!.ready < FRAMES) this.shown = -1;
    }
    const home = centre(this.future!, 0, 0), g = scale(worldToGal(f.eye), 1 / AU_PER_KPC);
    (u.uEye!.value as THREE.Vector3).set(...sub([g[0] + SUN_GC[0] + home[0], g[1] + SUN_GC[1] + home[1], g[2] + SUN_GC[2] + home[2]], [0, 0, 0]));
    u.uW!.value = Math.max(0, Math.min(1, at - i));
    u.uPx!.value = f.radPerPx;
    u.uScale!.value = f.pixelRatio;
  }
}
/** Galactic axes to world axes, in the row order Matrix3.set wants. */
function columns(): [number, number, number, number, number, number, number, number, number] {
  const [x, y, z] = [galToWorld([1, 0, 0]), galToWorld([0, 1, 0]), galToWorld([0, 0, 1])];
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}
