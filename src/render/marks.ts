import * as THREE from 'three';
import type { Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER, skyMaterial, toRender } from './util';

export interface Mark { pos: Vec3; color: string; /** Pixels across. */ px: number; alpha?: number; /** An open ring instead of a dot. */ ring?: boolean }

/** Glowing dots and rings that keep their size on screen. Scenes set the list; it is emptied between scenes. */
export class MarkLayer implements Layer {
  readonly object = new THREE.Group();
  marks: readonly Mark[] = [];
  private pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private room = 0;
  private readonly tints = new Map<string, THREE.Color>();

  private build(n: number): void {
    if (this.pts) { this.pts.geometry.dispose(); this.pts.material.dispose(); this.object.remove(this.pts); }
    this.room = Math.max(64, n * 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.room * 3), 3));
    g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(this.room * 4), 4));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(this.room * 2), 2));
    this.pts = new THREE.Points(g, skyMaterial({
      uniforms: { uScale: { value: 1 } },
      vertexShader: `attribute vec4 look; attribute vec2 size; uniform float uScale; varying vec4 vC; varying float vRing, vPx;
        void main() { vC = look; vRing = size.y; vPx = size.x; gl_PointSize = size.x * uScale; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
      fragmentShader: `varying vec4 vC; varying float vRing, vPx;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
          float dot_ = (exp(-r * r * 16.0) + 0.3 * exp(-r * r * 4.0)) * (1.0 - r), w = 3.0 / vPx;
          float ring = smoothstep(w, 0.0, abs(r - 1.0 + w));
          gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), (1.0 - vRing) * exp(-r * r * 30.0)), vC.a * mix(dot_, ring, vRing));
        }`,
    }));
    this.pts.frustumCulled = false;
    this.pts.renderOrder = ORDER.dots;
    this.object.add(this.pts);
  }
  update(f: Frame): void {
    this.object.visible = this.marks.length > 0;
    if (!this.object.visible) return;
    if (!this.pts || this.marks.length > this.room) this.build(this.marks.length);
    const g = this.pts!.geometry;
    const [pos, look, size] = [g.getAttribute('position'), g.getAttribute('look'), g.getAttribute('size')];
    const p = new THREE.Vector3();
    this.marks.forEach((m, i) => {
      toRender(m.pos, f.eye, p).normalize();
      pos!.setXYZ(i, p.x, p.y, p.z);
      let c = this.tints.get(m.color);
      if (!c) this.tints.set(m.color, (c = new THREE.Color(m.color)));
      look!.setXYZW(i, c.r, c.g, c.b, m.alpha ?? 1);
      size!.setXY(i, m.px, m.ring ? 1 : 0);
    });
    pos!.needsUpdate = look!.needsUpdate = size!.needsUpdate = true;
    g.setDrawRange(0, this.marks.length);
    this.pts!.material.uniforms.uScale!.value = f.pixelRatio;
  }
}
