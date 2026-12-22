import * as THREE from 'three';
import { edge, lost, moment, total, touching, type Pair } from '../core/ripples';
import { LINEUP_AT } from '../core/lineup';
import type { Frame, Layer } from './frame';
import { ORDER, toRender } from './util';

const RINGS = 220, SPOKES = 144, C = 299792.458;
export const RIPPLES_AT = LINEUP_AT;
/** How far out the sheet goes, km. It grows with the holes, so that every pair fills the picture. */
export const sheet = (p: Pair): number => touching(p) * 34;

/** Two black holes on a sheet that shows the ripples they send out. Distances, sizes and speeds are to scale; the height is not. */
export class RipplesLayer implements Layer {
  readonly object = new THREE.Group();
  pair: Pair | null = null;
  /** Seconds from the moment they touch. */
  time = 0;
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private holes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];

  private build(): void {
    const g = new THREE.BufferGeometry(), n = RINGS * (SPOKES + 1), index: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const at = g.attributes.at!.array as Float32Array;
    for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SPOKES; j++) {
      const k = i * (SPOKES + 1) + j;
      at[k * 3] = i / (RINGS - 1); at[k * 3 + 1] = j / SPOKES;
      if (i < RINGS - 1 && j < SPOKES) index.push(k, k + 1, k + SPOKES + 1, k + 1, k + SPOKES + 2, k + SPOKES + 1);
    }
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 at; varying vec3 vAt; void main() { vAt = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vAt;
        float line(float x) { float w = fwidth(x); return 1.0 - smoothstep(0.0, 1.5 * w, abs(fract(x - 0.5) - 0.5)); }
        void main() {
          float mesh = max(line(vAt.x * 34.0), line(vAt.y * 36.0) * smoothstep(0.03, 0.12, vAt.x));
          float h = clamp(vAt.z, -1.0, 1.0);
          vec3 c = h > 0.0 ? mix(vec3(0.16, 0.20, 0.32), vec3(1.0, 0.72, 0.38), h) : mix(vec3(0.16, 0.20, 0.32), vec3(0.30, 0.55, 1.0), -h);
          float fade = 1.0 - smoothstep(0.7, 1.0, vAt.x);
          gl_FragColor = vec4(c * (mesh * 0.75 + abs(h) * 0.42) * fade, 1.0);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = ORDER.transparent;
    this.object.add(this.mesh);
    const ball = new THREE.SphereGeometry(1, 48, 32);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(ball, new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec3 vN, vP; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
        fragmentShader: 'varying vec3 vN, vP; void main() { float rim = 1.0 - abs(dot(normalize(vN), normalize(vP))); gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * smoothstep(0.45, 0.95, rim), 1.0); }',
      }));
      m.frustumCulled = false;
      this.holes.push(m);
      this.object.add(m);
    }
  }
  /** Middles of the two holes, km from the balance point. Both the same once merged. */
  places(): [THREE.Vector3, THREE.Vector3] {
    const p = this.pair!, m = moment(p, this.time), d = new THREE.Vector3(Math.cos(m.angle), 0, -Math.sin(m.angle));
    return [d.clone().multiplyScalar((m.km * p.b) / total(p)), d.multiplyScalar((-m.km * p.a) / total(p))];
  }
  update(f: Frame): void {
    this.object.visible = this.pair !== null;
    const p = this.pair;
    if (!p) return;
    if (!this.mesh) this.build();
    const c = toRender(RIPPLES_AT, f.eye), g = this.mesh!.geometry, pos = g.attributes.position!.array as Float32Array, at = g.attributes.at!.array as Float32Array;
    const R = sheet(p), inner = touching(p) * 1.5;
    for (let i = 0; i < RINGS; i++) {
      const r = (i / (RINGS - 1)) * R;
      // What passes here now set out a little while ago.
      const m = moment(p, this.time - r / C), size = m.size * Math.min(1, (r / inner) ** 2) * (1 + r / (R * 0.5)) ** -1;
      const [cs, sn] = [Math.cos(2 * m.angle) * size, Math.sin(2 * m.angle) * size];
      for (let j = 0; j <= SPOKES; j++) {
        const a = (j / SPOKES) * 2 * Math.PI, h = Math.cos(2 * a) * cs + Math.sin(2 * a) * sn, k = (i * (SPOKES + 1) + j) * 3;
        pos[k] = Math.cos(a) * r; pos[k + 1] = h * R * 0.045; pos[k + 2] = -Math.sin(a) * r; at[k + 2] = h * 1.5;
      }
    }
    g.attributes.position!.needsUpdate = g.attributes.at!.needsUpdate = true;
    this.mesh!.position.copy(c);
    const spots = this.places(), merged = this.time >= 0;
    this.holes.forEach((h, i) => { h.position.copy(c).add(spots[i]!); h.scale.setScalar(edge(merged ? total(p) - lost(p) : i ? p.b : p.a)); h.visible = !(merged && i); });
    // No depth test, so the nearer one has to be drawn last.
    const near = this.holes[0]!.position.length() < this.holes[1]!.position.length() ? 0 : 1;
    this.holes[near]!.renderOrder = ORDER.transparent + 2;
    this.holes[1 - near]!.renderOrder = ORDER.transparent + 1;
  }
}
