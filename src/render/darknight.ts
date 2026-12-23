import * as THREE from 'three';
import { scatterStars, STAR, STEPS } from '../core/darknight';
import type { Frame, Layer } from './frame';
import { ORDER, skyMaterial } from './util';

/** Every star of an endless universe as a true disc: farther ones are smaller, but just as bright for their size. */
export class DarkNightLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** How far can be seen, in steps. */
  steps = 0;
  private dots: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private build(): void {
    const s = scatterStars(), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.dir, 3));
    g.setAttribute('far', new THREE.BufferAttribute(s.far, 1));
    g.setAttribute('tint', new THREE.BufferAttribute(s.tint, 1));
    this.dots = new THREE.Points(g, skyMaterial({
      blending: THREE.NormalBlending, uniforms: { uSteps: { value: 0 }, uPx: { value: 1 } },
      vertexShader: /* glsl */ `attribute float far, tint; uniform float uSteps, uPx; varying vec4 vC;
        void main() {
          if (far > uSteps) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vC = vec4(mix(vec3(1.0, 0.80, 0.52), vec3(1.0, 0.95, 0.86), tint), smoothstep(uSteps, uSteps - 0.8, far));
          gl_PointSize = 2.0 * asin(min(1.0, ${STAR.toFixed(5)} / far)) * uPx + 1.8;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        }`,
      fragmentShader: 'varying vec4 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, w = fwidth(r); float a = 1.0 - smoothstep(1.0 - 1.5 * w, 1.0, r); if (a <= 0.0) discard; gl_FragColor = vec4(vC.rgb * (0.84 + 0.16 * sqrt(max(0.0, 1.0 - r * r))), vC.a * a); }',
    }));
    this.dots.frustumCulled = false;
    this.dots.renderOrder = ORDER.stars + 6;
    this.object.add(this.dots);
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.dots) this.build();
    const u = this.dots!.material.uniforms;
    u.uSteps!.value = this.steps * (1 + 1 / STEPS); // the last shell fades in too
    u.uPx!.value = f.pixelRatio / f.radPerPx;
  }
}
