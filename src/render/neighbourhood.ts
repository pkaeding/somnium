import * as THREE from 'three';
import type { StarCatalog } from '../core/stars';
import { apparentMag, starDistPc, UNKNOWN_DISTANCE_PC } from '../core/stars';
import { AU_PER_PC, KM_PER_AU } from '../core/units';
import type { Frame, Layer } from './frame';
import { ORDER, skyMaterial, toRender } from './util';

/** The stars you can see from Earth, kept lit as you fly away so you can see how small a patch they fill. */
export class NeighbourhoodLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Radius of the counting shell in parsecs; 0 hides it. */
  shellPc = 0;
  limitMag = 6.5;
  private readonly pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly shell: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  constructor(cat: StarCatalog, n: number) {
    const pos: number[] = [];
    const mag: number[] = [];
    for (let i = 0; i < n; i++) {
      const d = starDistPc(cat, i);
      if (d > UNKNOWN_DISTANCE_PC) continue;
      pos.push(cat.position[i * 3]!, cat.position[i * 3 + 1]!, cat.position[i * 3 + 2]!);
      mag.push(apparentMag(cat.absMag[i]!, d));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('mag', new THREE.Float32BufferAttribute(mag, 1));
    this.pts = new THREE.Points(g, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uLimit: { value: 6.5 }, uShell: { value: 0 }, uScale: { value: 1 }, uAlpha: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float mag; uniform vec3 uEye; uniform float uLimit, uShell, uScale, uAlpha; varying vec4 vC;
        void main() {
          vec3 rel = position - uEye; float d = max(length(rel), 1e-6); bool in_ = length(position) <= uShell;
          vC = vec4(in_ ? vec3(1.0, 0.78, 0.36) : vec3(0.55, 0.75, 1.0), mag > uLimit ? 0.0 : uAlpha);
          gl_PointSize = uScale * (1.6 + 0.35 * max(0.0, 5.0 - mag));
          gl_Position = mag > uLimit ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: `varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0)); }`,
    }));
    this.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), skyMaterial({
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN; varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP; void main() { float e = 1.0 - abs(dot(normalize(vN), normalize(vP))); gl_FragColor = vec4(1.0, 0.76, 0.36, 0.02 + 0.3 * pow(e, 4.0)); }`,
    }));
    for (const o of [this.pts, this.shell]) {
      o.frustumCulled = false;
      o.renderOrder = ORDER.skyLines;
      this.object.add(o);
    }
  }
  update(f: Frame): void {
    this.object.visible = this.visible && f.view.mode === 'orbit';
    if (!this.object.visible) return;
    const u = this.pts.material.uniforms;
    (u.uEye!.value as THREE.Vector3).set(...f.eyePc);
    u.uLimit!.value = this.limitMag;
    u.uShell!.value = this.shellPc;
    u.uScale!.value = f.pixelRatio;
    // Fade in with distance: close to home the real stars do the job.
    u.uAlpha!.value = 0.85 * THREE.MathUtils.smoothstep(Math.hypot(...f.eyePc), 5, 120);
    this.shell.visible = this.shellPc > 0;
    toRender([0, 0, 0], f.eye, this.shell.position);
    this.shell.scale.setScalar(Math.max(1e-6, this.shellPc) * AU_PER_PC * KM_PER_AU);
  }
}
