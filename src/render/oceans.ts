import * as THREE from 'three';
import { CRACK_LONG, CRACKS, MOONS, type IceMoon } from '../core/oceans';
import { dice } from '../core/made';
import type { Vec3 } from '../core/vec';
import type { Frame, Layer, Quality } from './frame';
import { STAGE_AT } from './stage';
import { NOISE, ORDER, toRender } from './util';

const VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vP, vN, vV; void main() { vP = position; vN = mat3(modelMatrix) * normal; vec4 v = modelViewMatrix * vec4(position, 1.0); vV = v.xyz; gl_Position = projectionMatrix * v;
#include <logdepthbuf_vertex>
}`;
const HEAD = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vP, vN, vV; uniform vec3 uSun; uniform bool uSmall; uniform vec3 uR; uniform float uKm;
${NOISE}`;
/** Europa or Enceladus on the stage at true size, south up, with a quarter cut away or whole. */
export class OceansLayer implements Layer {
  readonly object = new THREE.Group();
  moon: IceMoon | null = null;
  cut = true;
  spray = false;
  sun: Vec3 = [0.7, 0.5, -0.5];
  private parts: { whole: THREE.Mesh; open: THREE.Mesh; faces: THREE.Mesh[]; mist: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; u: Record<string, THREE.IUniform> } | null = null;
  constructor(private readonly quality: Quality) {}
  private build() {
    const u: Record<string, THREE.IUniform> = { uSun: { value: new THREE.Vector3() }, uSmall: { value: false }, uR: { value: new THREE.Vector3() }, uKm: { value: 1 } };
    const look = { transparent: true, blending: THREE.NoBlending, uniforms: u, vertexShader: VERT } as const; // one queue: see makeGlobe
    const skin = new THREE.ShaderMaterial({ ...look, fragmentShader: `${HEAD}
      float vein(vec3 p, float w) { float n = fbm(p, 4) - 0.47; return smoothstep(w, 0.0, abs(n)); }
      void main() {
        #include <logdepthbuf_fragment>
        vec3 p = normalize(vP), c; float m = fbm(p * 6.0, 5);
        if (uSmall) {
          c = mix(vec3(0.74, 0.80, 0.86), vec3(0.97), m * 1.2);
          c *= 1.0 - 0.16 * vein(p * 5.0 + 3.0, 0.02);
          vec2 q = p.xz * uKm; float wob = 7.0 * (fbm(vec3(q * 0.03, 1.0), 3) - 0.5);
          if (p.y > 0.0) for (int i = 0; i < 4; i++) {
            float x = i == 0 ? ${CRACKS[0].toFixed(1)} : i == 1 ? ${CRACKS[1].toFixed(1)} : i == 2 ? ${CRACKS[2].toFixed(1)} : ${CRACKS[3].toFixed(1)};
            float d = abs(q.x - x + wob), along = smoothstep(${(CRACK_LONG / 2 + 6).toFixed(1)}, ${(CRACK_LONG / 2 - 14).toFixed(1)}, abs(q.y));
            c = mix(c, vec3(0.34, 0.62, 0.78), along * smoothstep(5.0, 1.5, d)); c *= 1.0 - 0.55 * along * smoothstep(1.4, 0.4, d);
          }
        } else {
          c = mix(vec3(0.72, 0.66, 0.56), vec3(0.95, 0.93, 0.87), m * 1.3);
          float v = max(max(vein(p * 1.7, 0.012), vein(p.zxy * 2.3 + 5.0, 0.010)), 0.7 * vein(p.yzx * 4.0 + 9.0, 0.014));
          c = mix(c, vec3(0.52, 0.28, 0.17), 0.8 * v);
          c = mix(c, vec3(0.60, 0.40, 0.28), 0.5 * smoothstep(0.56, 0.7, fbm(p * 3.0 + 21.0, 4)));
        }
        float d = dot(normalize(vN), uSun);
        gl_FragColor = vec4(c * c * (max(d, 0.0) * 1.05 + 0.035), 1.0);
        #include <colorspace_fragment>
      }` });
    // The inside glows by itself: it is a diagram, not a photograph.
    const inside = new THREE.ShaderMaterial({ ...look, side: THREE.DoubleSide, fragmentShader: `${HEAD}
      void main() {
        #include <logdepthbuf_fragment>
        float r = length(vP), n = fbm(vP * 14.0, 4); vec3 c;
        if (r > uR.x) c = mix(vec3(0.70, 0.86, 0.95), vec3(0.95, 0.98, 1.0), smoothstep(uR.x, 1.0, r));
        else if (r > uR.y) c = mix(vec3(0.03, 0.13, 0.34), vec3(0.10, 0.42, 0.72), smoothstep(uR.y, uR.x, r));
        else if (r > uR.z) c = mix(vec3(0.27, 0.19, 0.14), vec3(0.46, 0.33, 0.24), n * 1.3) * (0.7 + 0.35 * r);
        else c = vec3(0.50, 0.44, 0.42) * (0.75 + 0.4 * n);
        gl_FragColor = vec4(c * c * (vN.x > 0.0 ? 1.0 : 0.62), 1.0);
        #include <colorspace_fragment>
      }` });
    const [a, b] = ({ low: [64, 48], medium: [96, 64], high: [160, 110] } as const)[this.quality];
    const open = new THREE.Mesh(new THREE.SphereGeometry(1, a, b, 1.25 * Math.PI, 1.5 * Math.PI), skin);
    const whole = new THREE.Mesh(new THREE.SphereGeometry(1, a * 2, b * 2), skin);
    const half = new THREE.CircleGeometry(1, b * 2, -Math.PI / 2, Math.PI);
    const faces = [1.75, 2.25].map((t) => { const m = new THREE.Mesh(half, inside); m.rotation.y = t * Math.PI; return m; });
    const N = this.quality === 'low' ? 9000 : 20000, rnd = dice(41), seed = new Float32Array(N * 4), g = new THREE.BufferGeometry();
    for (let i = 0; i < N * 4; i++) seed[i] = rnd();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
    const R = MOONS.enceladus.radiusKm;
    const mist = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uPx: { value: 0.001 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute vec4 seed; uniform float uTime, uScale, uPx; varying float vA;
        void main() {
          int k = int(seed.x * 4.0); float x = k == 0 ? ${CRACKS[0].toFixed(1)} : k == 1 ? ${CRACKS[1].toFixed(1)} : k == 2 ? ${CRACKS[2].toFixed(1)} : ${CRACKS[3].toFixed(1)};
          // Each crack sprays hardest at a few jets.
          float jet = floor(fract(seed.x * 4.0) * 7.0), z = (jet / 6.0 - 0.5) * ${CRACK_LONG.toFixed(1)} * 0.86 + (seed.z - 0.5) * 9.0;
          float age = fract(seed.y + uTime * 0.05), h = 420.0 * age * (0.35 + 0.65 * seed.w);
          vec3 from = vec3(x, sqrt(${(R * R).toFixed(1)} - x * x - z * z), z), way = normalize(from);
          way = normalize(way + vec3(fract(seed.w * 57.0) - 0.5, 0.0, fract(seed.z * 91.0) - 0.5) * 0.34);
          vec4 v = modelViewMatrix * vec4((from + way * h) / ${R.toFixed(1)}, 1.0);
          vA = pow(1.0 - age, 1.6) * smoothstep(0.0, 0.02, age);
          gl_PointSize = clamp((1.6 + h * 0.035) / (length(v.xyz) * uPx), 1.5, 13.0) * uScale;
          gl_Position = projectionMatrix * v;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying float vA; void main() {
          #include <logdepthbuf_fragment>
          float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.62, 0.80, 1.0), vA * 0.24 * (1.0 - r * r)); }`,
    }));
    mist.renderOrder = ORDER.transparent;
    for (const m of [open, whole, ...faces]) m.renderOrder = ORDER.bodies;
    for (const m of [open, whole, ...faces, mist]) { m.frustumCulled = false; this.object.add(m); }
    return { whole, open, faces, mist, u };
  }
  update(f: Frame): void {
    this.object.visible = this.moon !== null;
    if (!this.moon) return;
    const { whole, open, faces, mist, u } = (this.parts ??= this.build()), m = this.moon, R = m.radiusKm;
    whole.visible = !this.cut; open.visible = this.cut; for (const x of faces) x.visible = this.cut;
    mist.visible = this.spray;
    this.object.position.copy(toRender(STAGE_AT, f.eye)); this.object.scale.setScalar(R);
    (u.uSun!.value as THREE.Vector3).set(...this.sun).normalize();
    u.uSmall!.value = m.id === 'enceladus'; u.uKm!.value = R;
    (u.uR!.value as THREE.Vector3).set((R - m.ice) / R, (R - m.floor) / R, m.iron / R);
    const p = mist.material.uniforms; p.uTime!.value = f.t; p.uScale!.value = f.pixelRatio; p.uPx!.value = f.radPerPx;
  }
}
