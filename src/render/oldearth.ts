import * as THREE from 'three';
import { BODY } from '../data/bodies';
import { makeGlare, pendingTextures, sphereGeometry, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { NOISE, ORDER, toRender } from './util';

export type Era = 'ice' | 'dinosaurs';
/** The way the globe's picture is wrapped: latitude and longitude to a direction in its own frame. */
export const onGlobe = (lat: number, lon: number): THREE.Vector3 => {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b));
};
/** Earth as it was, drawn just over Earth as it is. */
export class OldEarthLayer implements Layer {
  readonly object = new THREE.Group();
  era: Era | null = null;
  /** Ice ages: 0 is today's ice, 1 the most there was. */
  ice = 0;
  /** The impact: how far the fallout has spread (degrees), and the strength of its glow, its dust and the cold. */
  blast = { on: false, front: 0, heat: 0, shroud: 0, chill: 0, fire: 0 };
  private readonly balls = new Map<Era, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  private readonly flash = makeGlare(new THREE.Color(1, 0.75, 0.45));
  constructor(private readonly quality: Quality, private readonly site: { lat: number; lon: number }) {
    this.flash.material.uniforms.uDisc!.value = 0.12;
    this.object.add(this.flash);
  }
  private texture(file: string, colour = false): THREE.Texture {
    pendingTextures.count++;
    const done = () => { pendingTextures.count--; };
    const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/${file}`, done, undefined, done);
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  private ball(era: Era): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    let m = this.balls.get(era);
    if (m) return m;
    m = new THREE.Mesh(sphereGeometry(this.quality), new THREE.ShaderMaterial({
      transparent: true, blending: THREE.NoBlending, defines: era === 'ice' ? { ICE: '' } : {},
      uniforms: {
        uSun: { value: new THREE.Vector3() }, uMap: { value: this.texture(era === 'ice' ? 'earth/iceage.png' : 'earth/cretaceous.png') },
        uDay: { value: era === 'ice' ? this.texture('2k_earth_daymap.jpg', true) : null },
        uIce: { value: 0 }, uSite: { value: onGlobe(this.site.lat, this.site.lon) },
        uFront: { value: 0 }, uHeat: { value: 0 }, uShroud: { value: 0 }, uChill: { value: 0 }, uFire: { value: 0 }, uHit: { value: 0 },
      },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying vec2 vUv; varying vec3 vPos, vN, vObj;
        void main() {
          vUv = uv; vObj = position; vec4 w = modelMatrix * vec4(position, 1.0);
          vPos = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec2 vUv; varying vec3 vPos, vN, vObj;
        uniform vec3 uSun, uSite; uniform sampler2D uMap, uDay; uniform float uIce, uFront, uHeat, uShroud, uChill, uFire, uHit;
        ${NOISE}
        void main() {
          #include <logdepthbuf_fragment>
          vec3 n = normalize(vN), l = normalize(uSun - vPos), v = normalize(-vPos), o = normalize(vObj);
          vec3 map = texture2D(uMap, vUv).rgb, base, add = vec3(0.0);
          float rough = fbm(o * 28.0, 5) - 0.5, d = dot(n, l), dim = 1.0;
          #ifdef ICE
            base = texture2D(uDay, vUv).rgb;
            float dry = step(map.b, 0.5) * smoothstep(0.0, 0.03, map.g - mix(1.01, 0.07, uIce)) * step(0.001, uIce);
            base = mix(base, vec3(0.20, 0.19, 0.09) * (1.0 + rough * 0.6), dry);
            float ice = smoothstep(0.0, 0.07, map.r + rough * 0.09 - mix(1.03, 0.07, uIce)) * step(0.001, uIce);
            base = mix(base, vec3(0.60, 0.68, 0.76) * (1.0 + rough * 0.35), ice);
          #else
            float shore = (map.r * 255.0 - 128.0) * 6.0 + rough * 120.0;
            float land = smoothstep(-12.0, 12.0, shore), lat = abs(o.y);
            float damp = fbm(o * 5.0 + 9.0, 4);
            vec3 green = mix(vec3(0.045, 0.10, 0.025), vec3(0.09, 0.13, 0.04), damp), tan_ = vec3(0.30, 0.21, 0.11);
            vec3 ground = mix(green, tan_, smoothstep(0.42, 0.62, damp + 0.22 * exp(-pow((lat - 0.42) / 0.14, 2.0)) - 0.1 * exp(-lat * lat * 60.0))) * (1.0 + rough);
            vec3 sea = mix(vec3(0.012, 0.045, 0.11), vec3(0.03, 0.16, 0.21), smoothstep(-420.0, 0.0, shore));
            base = mix(sea, ground, land);
            float cold = smoothstep(0.0, 0.12, lat + rough * 0.2 - (1.02 - 0.045 * uChill)) * land;
            base = mix(base, vec3(0.75, 0.80, 0.85), cold * 0.85);
            float ang = acos(clamp(dot(o, uSite), -1.0, 1.0)), km = ang * 6371.0;
            // The scar: a hole ringed with raised rock, 180 km across.
            float scar = uHit * smoothstep(100.0, 80.0, km + rough * 14.0);
            base = mix(base, vec3(0.10, 0.07, 0.05), scar);
            base += uHit * vec3(0.10, 0.07, 0.04) * smoothstep(9.0, 0.0, abs(km - 92.0 + rough * 10.0));
            base = mix(base, vec3(0.16, 0.12, 0.09), uHit * 0.75 * smoothstep(1500.0, 200.0, km + rough * 500.0) * land);
            float under = smoothstep(0.0, 0.10, uFront - ang + rough * 0.12) * step(0.0001, uFront);
            float streak = 0.55 + 0.9 * fbm(vec3(o * 14.0 + uFront), 4);
            // Fallout glows as it comes down, most just behind the front.
            float fall = under * uHeat * (0.35 + 0.65 * exp(-max(0.0, uFront - ang) * 1.6));
            base *= 1.0 - 0.8 * fall;
            add += vec3(0.62, 0.105, 0.012) * fall * streak * streak;
            add += vec3(1.6, 0.75, 0.30) * uFire * exp(-pow(km / (140.0 + 900.0 * (1.0 - uFire)), 2.0));
            float dust = under * uShroud * (0.90 + 0.10 * streak);
            base = mix(base, vec3(0.085, 0.065, 0.05) * (0.7 + 0.6 * fbm(o * 6.0 + vec3(uFront, 0.0, uShroud), 4)), dust);
          #endif
          float light = smoothstep(-0.02, 0.18, d) * max(d, 0.0) + smoothstep(-0.1, 0.1, d) * 0.03;
          vec3 col = base * (light * 1.35 + 0.03) + add;
          float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0), clear = 1.0;
          #ifndef ICE
            clear = 1.0 - 0.85 * uShroud * step(0.0001, uFront);
          #endif
          col += mix(vec3(0.22, 0.13, 0.06), vec3(0.25, 0.5, 1.0), clear) * rim * smoothstep(-0.25, 0.5, d);
          gl_FragColor = vec4(col * dim, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    // After the planets, so that it hides the present-day globe beneath it.
    m.renderOrder = ORDER.bodies + 1;
    this.balls.set(era, m);
    this.object.add(m);
    return m;
  }
  update(f: Frame): void {
    this.object.visible = this.era !== null;
    if (!this.era) return;
    const on = this.ball(this.era);
    for (const m of this.balls.values()) m.visible = m === on;
    const r = BODY.earth.radiusKm * 1.0015, at = toRender(f.pos.get('earth')!, f.eye);
    const turn = spinMatrix(f.spin.get('earth')!);
    on.matrix.copy(turn).scale(new THREE.Vector3(r, r, r)).setPosition(at);
    on.matrixWorldNeedsUpdate = true;
    const u = on.material.uniforms, b = this.blast;
    toRender(f.pos.get('sun')!, f.eye, u.uSun!.value as THREE.Vector3);
    u.uIce!.value = this.ice;
    u.uFront!.value = b.on ? (b.front * Math.PI) / 180 : 0;
    u.uHeat!.value = b.heat; u.uShroud!.value = b.shroud; u.uChill!.value = -b.chill; u.uFire!.value = b.fire; u.uHit!.value = b.on ? 1 : 0;
    // The fireball stands up off the ground, so it needs a glow of its own.
    const lit = this.era === 'dinosaurs' && b.fire > 0.01;
    this.flash.visible = lit;
    if (lit) {
      const top = onGlobe(this.site.lat, this.site.lon).multiplyScalar(r + 60 + 300 * (1 - b.fire)).applyMatrix4(new THREE.Matrix4().extractRotation(turn)).add(at);
      this.flash.position.copy(top);
      this.flash.quaternion.copy(f.camera.quaternion);
      this.flash.scale.setScalar(900 + 2600 * (1 - b.fire));
      this.flash.material.uniforms.uGain!.value = Math.min(1, b.fire * 1.3);
    }
  }
}
