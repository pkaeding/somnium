import * as THREE from 'three';
import { N } from '../core/seeing';
import type { Frame, Layer } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { ORDER, toRender } from './util';

/** A star as a telescope's camera catches it, on a square card that faces the +z side of the stage. */
export class SeeingLayer implements Layer {
  readonly object: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  visible = false;
  /** Share of the picture's width that is shown. */
  crop = 1;
  /** Stage units across. */
  size = 4;
  private readonly bytes = new Uint8Array(N * N);
  private readonly texture = new THREE.DataTexture(this.bytes, N, N, THREE.RedFormat);
  constructor() {
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.object = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: { uMap: { value: this.texture }, uCrop: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D uMap; uniform float uCrop;
        float at(vec2 p) { return texture2D(uMap, p).r; }
        void main() {
          // The middle of the picture is the middle of cell N/2. A soft four-tap read hides the cells.
          vec2 p = (vUv - 0.5) * uCrop + 0.5 + ${(0.5 / N).toFixed(6)}; float e = ${(0.35 / N).toFixed(6)};
          float v = 0.25 * (at(p + vec2(e, e)) + at(p + vec2(-e, e)) + at(p + vec2(e, -e)) + at(p - vec2(e, e)));
          vec2 q = abs(vUv - 0.5); float edge = step(0.496, max(q.x, q.y));
          vec3 c = mix(vec3(0.015, 0.02, 0.035), vec3(1.0, 0.80, 0.52), smoothstep(0.0, 0.7, v)); c = mix(c, vec3(1.0), smoothstep(0.6, 1.0, v));
          gl_FragColor = vec4(mix(c, vec3(0.30, 0.29, 0.26), edge), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.dots;
  }
  /** Brightness of each cell; the brightest is shown white. */
  show(light: Float32Array): void {
    let top = 0; for (const v of light) if (v > top) top = v;
    for (let i = 0; i < light.length; i++) this.bytes[i] = 255 * (light[i]! / top) ** 0.8;
    this.texture.needsUpdate = true;
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    this.object.material.uniforms.uCrop!.value = this.crop;
    toRender(STAGE_AT, f.eye, this.object.position);
    this.object.scale.setScalar(this.size * STAGE_KM);
  }
}
