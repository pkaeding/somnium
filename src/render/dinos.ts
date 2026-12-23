import * as THREE from 'three';
import { rng } from '../core/galaxy';
import { SAUROPOD } from '../core/dinosky';
import { DEG } from '../core/units';
import { addScaled, scale } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER } from './util';

/** Long-necked dinosaurs and tall conifers, dark against the sky. */
export class DinosLayer implements Layer {
  readonly object = new THREE.Group();
  /** Animals and trees, trees alone, or nothing. */
  show: 'none' | 'trees' | 'all' = 'none';
  /** Compass direction of the middle of the group, degrees. */
  az = 180;
  private readonly trees: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly herd: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor() {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uX: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uAlpha: { value: 1 } },
      vertexShader: 'uniform vec3 uX, uUp, uZ; void main() { gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (uX * position.x + uUp * position.y + uZ * position.z), 1.0); }',
      fragmentShader: 'uniform float uAlpha; void main() { gl_FragColor = vec4(0.004, 0.006, 0.008, uAlpha); }',
    });
    // Metres: x right, y up from the eye, z away.
    const EYE = 2, mesh = (shapes: { pts: [number, number][]; z: number }[]) => {
      const out: number[] = [];
      for (const s of shapes) { const v = s.pts.map(([x, y]) => new THREE.Vector2(x, y)); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) for (const i of f) out.push(v[i]!.x, v[i]!.y - EYE, s.z); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = ORDER.ground + 5; this.object.add(m); return m;
    };
    const d = rng(12), wood: { pts: [number, number][]; z: number }[] = [];
    for (let i = 0; i < 80; i++) {
      const z = 90 + 160 * d(), x = (d() - 0.5) * 3.2 * z, h = 14 + 16 * d(), pts: [number, number][] = [[x - 0.5, 0]]; if (Math.abs(x / z) < 0.3 && d() < 0.75) continue;
      // Tiers of drooping branches, as on an araucaria.
      const tiers = 7; for (let k = 0; k < tiers; k++) { const w = h * 0.2 * (1 - k / (tiers + 1)) * (0.8 + 0.4 * d()), y = h * (0.3 + 0.62 * (k / tiers)); pts.push([x - 0.4, y], [x - w, y - h * 0.02], [x - 0.5, y + h * 0.05]); }
      pts.push([x, h]); const left = pts.slice(1, -1); for (const [a, b] of left.reverse()) pts.push([2 * x - a, b]); pts.push([x + 0.5, 0]); wood.push({ pts, z });
    }
    this.trees = mesh(wood);
    // Some 20 m long, like Brachiosaurus.
    this.herd = mesh(([[-13, 74, 18, 1], [9, 60, 21, -1], [17, 95, 17, -1], [4.5, 66, 8, -1]] as const).map(([x, z, long, way]) => ({ z, pts: SAUROPOD.slice(0, -1).map(([a, b]): [number, number] => [x + a * way * long * 0.9, b * long]) })));
  }
  update(f: Frame): void {
    this.object.visible = this.show !== 'none' && f.site !== null; this.herd.visible = this.show === 'all'; this.trees.visible = true;
    if (!f.site) return;
    const { up, north, east } = f.site.state, c = Math.cos(this.az * DEG), s = Math.sin(this.az * DEG), u = this.herd.material.uniforms;
    (u.uUp!.value as THREE.Vector3).set(...up); (u.uZ!.value as THREE.Vector3).set(...addScaled(scale(north, c), east, s)); (u.uX!.value as THREE.Vector3).set(...addScaled(scale(east, c), north, -s));
    u.uAlpha!.value = f.arrival;
  }
}
