import * as THREE from 'three';
import { BODY } from '../data/bodies';
import { photo, plain, sphereGeometry, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { NOISE, ORDER, toRender } from './util';

/** Mars with its low ground flooded, drawn just over Mars as it is. */
export class MarsSeaLayer implements Layer {
  readonly object = new THREE.Group();
  on = false;
  /** Height of the water, metres. */
  level = -8000;
  frozen = false;
  private ball: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  constructor(private readonly quality: Quality) {}
  private build(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const m = new THREE.Mesh(sphereGeometry(this.quality), new THREE.ShaderMaterial({
      transparent: true, blending: THREE.NoBlending,
      uniforms: { uSun: { value: new THREE.Vector3() }, uMap: { value: plain('#a8583a') }, uHigh: { value: plain('#ffffff') }, uReady: { value: 0 }, uLevel: { value: -8000 }, uIce: { value: 0 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying vec2 vUv; varying vec3 vPos, vN, vObj, vE, vS;
        void main() {
          vUv = uv; vObj = position; vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; mat3 r = mat3(modelMatrix);
          vN = normalize(r * normal); vec3 e = vec3(position.z, 0.0, -position.x); e = length(e) > 1e-4 ? normalize(e) : vec3(1.0, 0.0, 0.0); vE = normalize(r * e); vS = normalize(r * cross(position, e));
          gl_Position = projectionMatrix * viewMatrix * w;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec2 vUv; varying vec3 vPos, vN, vObj, vE, vS;
        uniform vec3 uSun; uniform sampler2D uMap, uHigh; uniform float uReady, uLevel, uIce;
        ${NOISE}
        float high(vec2 p) { float c = texture2D(uHigh, p).r * 255.0; return c < 205.0 ? c * 40.0 - 8200.0 : (c - 205.0) * 440.0; }
        void main() {
          #include <logdepthbuf_fragment>
          vec3 n = normalize(vN), l = normalize(uSun - vPos), v = normalize(-vPos), o = normalize(vObj), base = texture2D(uMap, vUv).rgb;
          float day = dot(n, l), h = high(vUv), rough = fbm(o * 30.0, 5) - 0.5, wet = uReady * smoothstep(-25.0, 25.0, uLevel - h + rough * 110.0) * step(-7990.0, uLevel);
          // Slopes, from the heights either side, make hills stand out.
          vec2 px = vec2(1.0 / 720.0, 1.0 / 360.0); float east = high(vUv + vec2(px.x, 0.0)) - high(vUv - vec2(px.x, 0.0)), north = high(vUv + vec2(0.0, px.y)) - high(vUv - vec2(0.0, px.y));
          vec3 e = normalize(vE), up = normalize(vS);
          vec3 bump = normalize(n - uReady * 0.00016 * (e * east / max(0.2, sqrt(1.0 - o.y * o.y)) + up * north));
          float d = mix(dot(bump, l), day, wet);
          float deep = clamp((uLevel - h) / 2500.0, 0.0, 1.0);
          vec3 water = mix(vec3(0.05, 0.19, 0.22), vec3(0.010, 0.045, 0.12), smoothstep(0.0, 0.7, deep));
          water += vec3(0.9, 0.8, 0.65) * pow(max(dot(reflect(-l, n), v), 0.0), 24.0) * 0.12 * (0.7 + 1.2 * rough) * (1.0 - uIce);
          float crack = smoothstep(0.03, 0.0, abs(fbm(o * 17.0 + 4.0, 4) - 0.5));
          vec3 ice = mix(vec3(0.62, 0.68, 0.74), vec3(0.42, 0.40, 0.40), 0.5 * rough + 0.25) * (1.0 - 0.35 * crack);
          base = mix(base, mix(water, ice, uIce), wet);
          float light = smoothstep(-0.02, 0.18, day) * max(d, 0.0) + 0.012;
          vec3 col = base * light * 1.35;
          float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0), damp = smoothstep(-7000.0, -3500.0, uLevel) * uReady;
          col += mix(vec3(0.20, 0.11, 0.06), vec3(0.30, 0.42, 0.62), damp) * rim * smoothstep(-0.2, 0.5, day) * (0.5 + 0.5 * damp);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = ORDER.bodies + 1;
    const u = m.material.uniforms;
    void photo('2k_mars.jpg').then((t) => { if (t) u.uMap!.value = t; });
    void photo('mars/heights.png').then((t) => { if (!t) return; const h = t.clone(); h.colorSpace = THREE.NoColorSpace; h.generateMipmaps = false; h.minFilter = THREE.LinearFilter; h.needsUpdate = true; u.uHigh!.value = h; u.uReady!.value = 1; });
    this.object.add(m); return m;
  }
  update(f: Frame): void {
    this.object.visible = this.on; if (!this.on) return;
    const m = (this.ball ??= this.build()), r = BODY.mars.radiusKm * 1.0015, u = m.material.uniforms;
    m.matrix.copy(spinMatrix(f.spin.get('mars')!)).scale(new THREE.Vector3(r, r, r)).setPosition(toRender(f.pos.get('mars')!, f.eye)); m.matrixWorldNeedsUpdate = true;
    toRender(f.pos.get('sun')!, f.eye, u.uSun!.value as THREE.Vector3); u.uLevel!.value = this.level; u.uIce!.value = this.frozen ? 1 : 0;
  }
}
