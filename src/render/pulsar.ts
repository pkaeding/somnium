import * as THREE from 'three';
import { BEAM, beam } from '../core/pulsars';
import type { Frame, Layer } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { ORDER, toRender } from './util';

const LONG = 14;
/** A neutron star on the stage, one unit in radius, with its two beams. */
export class PulsarLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Turns made so far. */
  turn = 0;
  private star: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  private beams: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  private build(): void {
    this.star = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
      uniforms: { uHot: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.0); vV = v.xyz; gl_Position = projectionMatrix * v; }',
      // Hot spots where the beams leave.
      fragmentShader: 'uniform vec3 uHot; varying vec3 vN, vV, vP; void main() { float e = dot(normalize(vN), normalize(-vV)), h = abs(dot(normalize(vP), uHot)); gl_FragColor = vec4(mix(vec3(0.30, 0.42, 0.85), vec3(0.70, 0.82, 1.0), e) * (0.55 + 0.5 * e) + vec3(1.0, 0.9, 0.7) * smoothstep(0.95, 0.995, h), 1.0); }',
    }));
    const g = new THREE.ConeGeometry(Math.tan(BEAM) * LONG, LONG, 48, 1, true).translate(0, -LONG / 2, 0).rotateX(Math.PI); // tip at the middle, opening upward
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying float vH; varying vec3 vN, vV; void main() { vH = position.y; vN = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.0); vV = v.xyz; gl_Position = projectionMatrix * v; }',
        fragmentShader: `varying float vH; varying vec3 vN, vV; void main() { float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.62, 0.80, 1.0) * 0.5 * smoothstep(0.0, 0.9, e) * exp(-vH / 6.0) * smoothstep(${LONG.toFixed(1)}, ${(LONG * 0.6).toFixed(1)}, vH), 1.0); }`,
      }));
      m.renderOrder = ORDER.transparent;
      this.beams.push(m);
    }
    this.object.add(this.star, ...this.beams);
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.star) this.build();
    this.object.position.copy(toRender(STAGE_AT, f.eye));
    this.object.scale.setScalar(STAGE_KM);
    const up = new THREE.Vector3(0, 1, 0);
    this.beams.forEach((m, i) => m.quaternion.setFromUnitVectors(up, new THREE.Vector3(...beam(this.turn, i ? -1 : 1))));
    (this.star!.material.uniforms.uHot!.value as THREE.Vector3).set(...beam(this.turn));
  }
}
