import * as THREE from 'three';
import type { Vec3 } from '../core/vec';
import type { Frame, Layer, Quality } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { NOISE, ORDER, toRender } from './util';

export interface RockLook { /** Half-lengths of the axes, stage units; the middle one is the axis it spins on. */ axes: Vec3; /** Share of the radius by which it is out of true. */ lump: number; seed: number; color: string; /** Faint stripes that show it turning. */ stripes?: boolean; /** Angle turned, radians. */ turn: number; /** Where on the stage, and how much bigger than one unit. */ at?: Vec3; size?: number }
/** One world on the stage, from a lump to a ball. */
export class RockLayer implements Layer {
  readonly object = new THREE.Group();
  looks: RockLook[] = [];
  sun: Vec3 = [0.6, 0.45, 0.7];
  private readonly meshes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  constructor(private readonly quality: Quality) {}
  private build() {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, { low: 40, medium: 64, high: 110 }[this.quality]), new THREE.ShaderMaterial({
      uniforms: { uAxes: { value: new THREE.Vector3() }, uLump: { value: 0 }, uSeed: { value: 0 }, uColor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uStripes: { value: 0 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        uniform vec3 uAxes; uniform float uLump, uSeed; varying vec3 vN, vP;
        ${NOISE}
        // Bowls with raised rims, a few big and many small.
        float pits(vec3 p, float k) {
          vec3 i = floor(p * k), f = fract(p * k); float h = 0.0;
          for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) {
            vec3 o = vec3(a, b, c), q = i + o; float r = 0.25 + 0.4 * hash31(q + 7.0), d = length(o + vec3(hash31(q), hash31(q + 3.1), hash31(q + 5.7)) - f) / r;
            h += d < 1.25 ? (d < 1.0 ? (d * d - 1.0) * 0.5 + 0.12 * smoothstep(0.6, 1.0, d) : 0.12 * (1.25 - d) * 4.0) * r : 0.0;
          }
          return h / k;
        }
        vec3 shape(vec3 n) {
          float big = (fbm(n * 1.3 + uSeed, 3) - 0.45) * 3.4 * uLump, rough = min(1.0, uLump * 6.0);
          return n * uAxes * (1.0 + big + rough * (pits(n + uSeed, 2.2) * 0.55 + pits(n + uSeed, 6.0) * 0.8 + 0.02 * (fbm(n * 11.0 + uSeed, 4) - 0.5)) + (1.0 - rough) * 0.003 * pits(n, 7.0) * 10.0);
        }
        void main() {
          vec3 n = normalize(position), t = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = cross(n, t), p = shape(n);
          const float e = 0.012;
          vN = normalize(mat3(modelMatrix) * normalize(cross(shape(normalize(n + t * e)) - p, shape(normalize(n + b * e)) - p))); if (dot(vN, mat3(modelMatrix) * n) < 0.0) vN = -vN;
          vP = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform vec3 uColor, uSun; uniform float uStripes, uSeed; varying vec3 vN, vP;
        ${NOISE}
        void main() {
          #include <logdepthbuf_fragment>
          float m = fbm(vP * 5.0 + uSeed, 5); vec3 c = uColor * mix(0.75 + 0.5 * m, 0.9 + 0.2 * m, uStripes);
          c *= 1.0 - uStripes * 0.22 * smoothstep(0.35, 0.65, vnoise(vec3(1.0, vP.y * 9.0, 2.0)));
          // One line from pole to pole, so that you can see it turn.
          c *= 1.0 - uStripes * 0.5 * smoothstep(0.035, 0.02, abs(vP.z)) * step(0.0, vP.x);
          gl_FragColor = vec4(c * (max(dot(normalize(vN), uSun), 0.0) * 1.15 + 0.035), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = ORDER.bodies; m.material.transparent = true; m.material.blending = THREE.NoBlending;
    this.object.add(m);
    return m;
  }
  update(f: Frame): void {
    this.object.visible = this.looks.length > 0;
    if (!this.object.visible) return;
    this.object.position.copy(toRender(STAGE_AT, f.eye)); this.object.scale.setScalar(STAGE_KM);
    this.meshes.forEach((m, i) => { m.visible = i < this.looks.length; });
    this.looks.forEach((l, i) => this.place((this.meshes[i] ??= this.build()), l));
  }
  private place(m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, l: RockLook): void {
    const u = m.material.uniforms;
    m.rotation.y = l.turn; m.position.set(...(l.at ?? [0, 0, 0] as Vec3)); m.scale.setScalar(l.size ?? 1);
    (u.uAxes!.value as THREE.Vector3).set(...l.axes); (u.uColor!.value as THREE.Color).set(l.color); (u.uSun!.value as THREE.Vector3).set(...this.sun).normalize();
    u.uLump!.value = l.lump; u.uSeed!.value = l.seed; u.uStripes!.value = l.stripes ? 1 : 0;
  }
}
