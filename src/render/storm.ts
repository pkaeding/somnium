import * as THREE from 'three';
import { norm, perpendicular, cross } from '../core/vec';
import { KM_PER_AU } from '../core/units';
import type { Frame, Layer } from './frame';
import { ORDER, toRender, v3 } from './util';

const PUFFS = 1400;
/** A cloud of the Sun's own gas on its way to Earth. Real ones are far too thin to see like this. */
export class StormLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Front edge, AU from the Sun. */
  front = 0;
  private puffs: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;

  private build(): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    // Fixed scatter: angle off the line to Earth, turn about it, depth behind the front, and a shade.
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const a = new Float32Array(PUFFS * 4);
    for (let i = 0; i < PUFFS; i++) a.set([Math.sqrt(rnd()) * 0.62, rnd() * 6.2832, rnd() ** 1.7, rnd()], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
    g.setAttribute('seed', new THREE.BufferAttribute(a, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uSun: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uFront: { value: 0 }, uPx: { value: 1 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute vec4 seed; uniform vec3 uSun, uX, uY, uZ; uniform float uFront, uPx, uScale; varying float vA, vShade;
        void main() {
          float s = sin(seed.x), r = uFront * (1.0 - 0.30 * seed.x * seed.x) * (1.0 - 0.26 * seed.z * (0.6 + 0.4 * sin(seed.y * 3.0)));
          vec3 p = uSun + (uX * cos(seed.x) + (uY * cos(seed.y) + uZ * sin(seed.y)) * s) * r * ${KM_PER_AU.toFixed(1)};
          vec4 q = viewMatrix * vec4(p, 1.0);
          float px = (0.055 + 0.06 * seed.w) * max(uFront, 0.04) * ${KM_PER_AU.toFixed(1)} / (length(q.xyz) * uPx);
          gl_PointSize = clamp(px * 2.0, 2.0, 200.0) * uScale;
          vA = (0.022 + 0.05 * exp(-seed.z * 5.0)) * smoothstep(0.0, 0.05, uFront) * smoothstep(1.5, 1.0, uFront); vShade = seed.z;
          gl_Position = projectionMatrix * q;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying float vA, vShade;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
          #include <logdepthbuf_fragment>
          gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.38), vec3(0.85, 0.26, 0.12), vShade), vA * (1.0 - d) * (1.0 - d));
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false;
    m.renderOrder = ORDER.glow;
    this.object.add(m);
    return m;
  }
  update(f: Frame): void {
    this.object.visible = this.visible && this.front > 0;
    if (!this.object.visible) return;
    this.puffs ??= this.build();
    const u = this.puffs.material.uniforms;
    const x = norm(f.pos.get('earth')!), y = perpendicular(x);
    toRender(f.pos.get('sun')!, f.eye, u.uSun!.value as THREE.Vector3);
    u.uX!.value = v3(x); u.uY!.value = v3(y); u.uZ!.value = v3(cross(x, y));
    u.uFront!.value = this.front;
    u.uPx!.value = f.radPerPx;
    u.uScale!.value = f.pixelRatio;
  }
}
