import * as THREE from 'three';
import { BODIES, BODY, type BodyId, type BodyInfo } from '../data/bodies';
import type { Spin } from '../core/ephemeris';
import { osculatingOrbit } from '../core/ephemeris';
import type { Orbit } from '../core/kepler';
import { orbitPointE, solveKepler } from '../core/kepler';
import { airTint } from '../core/moonlook';
import { altAz } from '../core/observer';
import { reflectedMag } from '../core/photometry';
import { sunMagFrom } from '../core/stars';
import { KM_PER_AU } from '../core/units';
import { add, cross, dist, sub, type Vec3 } from '../core/vec';
import type { Frame, Layer, Quality } from './frame';
import { NOISE, ORDER, STAR_LOOK, STAR_SPRITE, toRender, v3 } from './util';

const loader = new THREE.TextureLoader();
export const pendingTextures = { count: 0 };
/** Pictures asked for so far, each fetched once however many globes wear it. */
const photos = new Map<string, Promise<THREE.Texture | null>>();
export function photo(file: string): Promise<THREE.Texture | null> {
  let p = photos.get(file);
  if (p) return p;
  pendingTextures.count++;
  p = loader.loadAsync(`${import.meta.env.BASE_URL}textures/${file}`).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }, () => null).finally(() => { pendingTextures.count--; });
  photos.set(file, p);
  return p;
}
/** One plain dot of colour, worn until the picture arrives. */
export function plain(color: string, alpha = 1): THREE.Texture {
  const c = new THREE.Color(color).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  const t = new THREE.DataTexture(new Uint8Array([c.r, c.g, c.b, alpha].map((v) => Math.round(v * 255))), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
/** Fetch these pictures the first time that the ball is on screen and more than a speck. They are most of the site's weight. */
function whenSeen(m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>, files: Record<string, string | undefined>, reach = 1): void {
  const at = new THREE.Vector3();
  m.onBeforeRender = (_r, _s, camera) => {
    const r = m.matrixWorld.getMaxScaleOnAxis() * reach, e = camera.projectionMatrix.elements;
    at.setFromMatrixPosition(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    const d = at.length(), size = d > r * 1.01 ? (e[5]! * r) / Math.sqrt(d * d - r * r) : 9;
    if (size < 0.02) return; // a few pixels: its plain colour will do
    if (size < 1) { if (at.z > 0) return; at.applyMatrix4(camera.projectionMatrix); if (Math.abs(at.x) > 1.2 + size || Math.abs(at.y) > 1.2 + size) return; }
    m.onBeforeRender = () => {};
    for (const [name, file] of Object.entries(files)) if (file) void photo(file).then((t) => { if (t) { m.material.uniforms[name]!.value = t; m.material.uniformsNeedUpdate = true; } });
  };
}

/** Orientation matrix for a globe whose texture has longitude 0 at the centre. */
export function spinMatrix(s: Spin, out = new THREE.Matrix4()): THREE.Matrix4 {
  return out.makeBasis(v3(s.prime), v3(s.pole), v3(cross(s.prime, s.pole)));
}

const MAX_OCC = 4;
const SURFACE_VERT = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv; varying vec3 vPos; varying vec3 vN; varying vec3 vObj;
void main() {
  vUv = uv; vObj = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
  #include <logdepthbuf_vertex>
}`;
const SURFACE_FRAG = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec2 vUv; varying vec3 vPos; varying vec3 vN; varying vec3 vObj;
uniform vec3 uSun, uColor, uAir, uLight; uniform float uSunR, uAmbient, uSeed;
uniform sampler2D uMap, uNight, uClouds;
#ifdef RINGS
uniform vec4 uRing; uniform vec3 uRingAt; uniform sampler2D uRingMap;
#endif
uniform vec4 uOcc[${MAX_OCC}]; uniform vec3 uOccGlow[${MAX_OCC}];
${NOISE}
// Fraction of the Sun hidden behind a sphere, by comparing two discs in angle space.
float covered(vec3 p, vec4 o) {
  if (o.w <= 0.0) return 0.0;
  vec3 s = uSun - p, q = o.xyz - p; float ds = length(s), dq = length(q);
  if (dq >= ds) return 0.0;
  float a = uSunR / ds, b = o.w / dq, c = length(cross(s / ds, q / dq));
  if (dot(s, q) < 0.0) return 0.0;
  return min(1.0, (b * b) / (a * a)) * (1.0 - smoothstep(abs(a - b), a + b, c));
}
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vN), l = normalize(uSun - vPos), v = normalize(-vPos);
  #ifdef TEXTURED
    vec3 base = texture2D(uMap, vUv).rgb;
  #else
    // No global photo for this body: a plain mottled ball in its true overall colour.
    float m = fbm(vObj * 3.0 + uSeed, 5), k = fbm(vObj * 11.0 + uSeed * 2.0, 4);
    vec3 base = uColor * (0.62 + 0.55 * m) * (0.8 + 0.4 * k);
  #endif
  float d = dot(n, l);
  #ifdef CLOUDS
    float cl = texture2D(uClouds, vUv).r; base = mix(base, vec3(0.92), cl * 0.85);
  #endif
  float light = smoothstep(-0.02, 0.18, d) * max(d, 0.0) + smoothstep(-0.1, 0.1, d) * 0.03;
  vec3 glow = vec3(0.0); float vis = 1.0;
  for (int i = 0; i < ${MAX_OCC}; i++) { float c = covered(vPos, uOcc[i]); vis *= 1.0 - c; glow += c * uOccGlow[i]; }
  #ifdef RINGS
    // Follow the sunbeam back to the ring plane: whatever ring it crosses dims it.
    float h = dot(uRingAt - vPos, uRing.xyz) / dot(l, uRing.xyz);
    if (h > 0.0) {
      float rr = (length(vPos + l * h - uRingAt) / uRing.w - RING_IN) / (RING_OUT - RING_IN);
      if (rr > 0.0 && rr < 1.0) vis *= 1.0 - 0.85 * texture2D(uRingMap, vec2(rr, 0.5)).a;
    }
  #endif
  vec3 col = base * uLight * (light * vis * 1.35 + uAmbient) + base * glow * max(d, 0.0);
  #ifdef NIGHTMAP
    vec3 city = texture2D(uNight, vUv).rgb; col += city * city * 1.6 * smoothstep(0.05, -0.2, d);
  #endif
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += uAir * rim * smoothstep(-0.25, 0.5, d) * vis;
  // Backlit air: every sunrise and sunset at once, seen when the globe hides the Sun.
  float behind = smoothstep(0.985, 0.9995, dot(-v, l));
  col += uAir.b * vec3(4.2, 1.15, 0.35) * behind * pow(1.0 - max(dot(n, v), 0.0), 7.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const SPHERE = { low: [48, 32], medium: [96, 64], high: [160, 100] } as const;
let sphere: THREE.SphereGeometry | null = null;
export function sphereGeometry(q: Quality): THREE.SphereGeometry {
  return (sphere ??= new THREE.SphereGeometry(1, ...SPHERE[q]));
}

const [RING_IN, RING_OUT] = [74500 / 58232, 140220 / 58232];
export interface GlobeLook { rings?: boolean; color: string; texture?: string; air?: Vec3; earth?: boolean; seed?: number }
/** A lit sphere with analytic eclipse shadows. Used for planets here and around other stars. */
export function makeGlobe(look: GlobeLook, q: Quality): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const defines: Record<string, string> = {};
  if (look.texture) defines.TEXTURED = '';
  if (look.earth) { defines.NIGHTMAP = ''; defines.CLOUDS = ''; }
  if (look.rings) { defines.RINGS = ''; defines.RING_IN = RING_IN.toFixed(5); defines.RING_OUT = RING_OUT.toFixed(5); }
  const mat = new THREE.ShaderMaterial({
    // Not see-through. three draws every opaque object before any transparent one, whatever the
    // renderOrder, which would paint the stars over the planets. This keeps them in one queue.
    transparent: true, blending: THREE.NoBlending,
    defines,
    uniforms: {
      uSun: { value: new THREE.Vector3() }, uSunR: { value: BODY.sun.radiusKm }, uLight: { value: new THREE.Vector3(1, 1, 1) },
      uColor: { value: new THREE.Color(look.color) }, uAir: { value: new THREE.Vector3(...(look.air ?? [0, 0, 0])) },
      uAmbient: { value: 0.012 }, uSeed: { value: look.seed ?? 0 },
      uMap: { value: look.texture ? plain(look.color) : null },
      uNight: { value: look.earth ? plain('#000000') : null },
      uClouds: { value: look.earth ? plain('#000000') : null },
      ...(look.rings ? { uRing: { value: new THREE.Vector4() }, uRingAt: { value: new THREE.Vector3() }, uRingMap: { value: plain('#000000', 0) } } : {}),
      uOcc: { value: Array.from({ length: MAX_OCC }, () => new THREE.Vector4()) },
      uOccGlow: { value: Array.from({ length: MAX_OCC }, () => new THREE.Vector3()) },
    },
    vertexShader: SURFACE_VERT, fragmentShader: SURFACE_FRAG,
  });
  const m = new THREE.Mesh(sphereGeometry(q), mat);
  whenSeen(m, { uMap: look.texture, uNight: look.earth ? '2k_earth_nightmap.jpg' : undefined, uClouds: look.earth ? '2k_earth_clouds.jpg' : undefined, uRingMap: look.rings ? '2k_saturn_ring_alpha.png' : undefined });
  m.frustumCulled = false;
  m.renderOrder = ORDER.bodies;
  m.matrixAutoUpdate = false;
  return m;
}

/** A glowing sphere: the Sun, or another star up close. */
export function makeStarBall(color: THREE.Color, q: Quality, map?: string): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(sphereGeometry(q), new THREE.ShaderMaterial({
    transparent: true, blending: THREE.NoBlending, // see makeGlobe
    uniforms: { uColor: { value: color }, uTime: { value: 0 }, uMap: { value: map ? plain('#ffb45a') : null } },
    defines: map ? { TEXTURED: '' } : {},
    vertexShader: SURFACE_VERT,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 vUv; varying vec3 vPos; varying vec3 vN; varying vec3 vObj;
      uniform vec3 uColor; uniform float uTime; uniform sampler2D uMap;
      ${NOISE}
      void main() {
        #include <logdepthbuf_fragment>
        float mu = max(dot(normalize(vN), normalize(-vPos)), 0.0);
        float g = fbm(vObj * 9.0 + vec3(0.0, uTime * 0.03, 0.0), 5);
        vec3 c = uColor * (0.75 + 0.5 * g);
        #ifdef TEXTURED
          c = mix(c, texture2D(uMap, vUv).rgb * vec3(1.25, 1.2, 1.1), 0.55);
        #endif
        gl_FragColor = vec4(c * (0.35 + 0.65 * pow(mu, 0.6)), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  if (map) whenSeen(m, { uMap: map });
  m.frustumCulled = false;
  m.renderOrder = ORDER.bodies;
  m.matrixAutoUpdate = false;
  return m;
}

/** Additive glare around a star. Size is set per frame in km. */
export function makeGlare(color: THREE.Color): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: color }, uDisc: { value: 0.1 }, uGain: { value: 1 }, uCorona: { value: 0 } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 vP; uniform vec3 uColor; uniform float uDisc, uGain, uCorona;
      ${NOISE}
      void main() {
        #include <logdepthbuf_fragment>
        float r = length(vP); if (r > 1.0) discard;
        float x = max(r / uDisc, 0.02), fade = smoothstep(1.0, 0.45, r);
        float g = (0.55 * exp(-(x - 1.0) * 1.1) + 0.12 / (x * x)) * mix(1.0, 0.45, smoothstep(0.05, 0.25, uDisc) * smoothstep(1.02, 0.9, x));
        // In totality the pearly corona shows: streamers, drawn wider near the equator.
        float a = atan(vP.y, vP.x);
        float rays = 0.55 + 0.9 * vnoise(vec3(cos(a) * 3.0, sin(a) * 3.0, 2.0)) * (0.6 + 0.4 * vnoise(vec3(cos(a) * 11.0, sin(a) * 11.0, 5.0)));
        float co = rays * 0.85 * pow(max(x, 1.0), -2.6 + 0.8 * abs(cos(a)));
        vec3 c = mix(uColor * min(g, 1.0), vec3(0.93, 0.96, 1.0) * co, uCorona);
        gl_FragColor = vec4(c, fade * uGain);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = ORDER.glow;
  return m;
}

/** Points sized by apparent magnitude: how any body looks from too far off to be a disc. */
export class DotCloud {
  readonly object: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly pos; private readonly mag; private readonly col; private readonly floor;
  constructor(readonly n: number) {
    const g = new THREE.BufferGeometry();
    const attr = (name: string, k: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(n * k), k);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.pos = attr('position', 3); this.mag = attr('mag', 1); this.col = attr('color', 3); this.floor = attr('floorA', 1);
    this.object = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uLimit: { value: 6.5 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute float mag, floorA; attribute vec3 color; uniform float uLimit, uScale; varying vec4 vColor; varying float vSize;
        ${STAR_LOOK}
        void main() {
          vec2 look = starLook(mag, uLimit, uScale);
          // floorA keeps a body visible as a marker even when it would be too faint to see.
          look = max(look, vec2(5.0 * uScale, 0.85) * floorA);
          vColor = vec4(color, look.y); vSize = look.x; gl_PointSize = look.x;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
          if (look.y <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec4 vColor; varying float vSize;
        ${STAR_SPRITE}
        void main() {
          #include <logdepthbuf_fragment>
          float s = starSprite(gl_PointCoord, vSize);
          gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), smoothstep(0.6, 1.0, s) * 0.5), s * vColor.a);
          #include <colorspace_fragment>
        }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.dots;
  }
  /** `opacity` 0 hides the point. `marker` 0..1 is a minimum visibility. */
  set(i: number, p: THREE.Vector3, mag: number, color: THREE.Color, marker: number, shown: boolean): void {
    this.pos.setXYZ(i, p.x, p.y, p.z);
    this.mag.setX(i, shown ? mag : 99);
    this.col.setXYZ(i, color.r, color.g, color.b);
    this.floor.setX(i, shown ? marker : 0);
  }
  commit(limit: number, scale: number): void {
    for (const a of [this.pos, this.mag, this.col, this.floor]) a.needsUpdate = true;
    this.object.material.uniforms.uLimit!.value = limit;
    this.object.material.uniforms.uScale!.value = scale;
  }
}

const AIR: Partial<Record<BodyId, Vec3>> = {
  earth: [0.25, 0.5, 1], venus: [0.5, 0.42, 0.25], mars: [0.35, 0.2, 0.12], titan: [0.5, 0.28, 0.08],
  uranus: [0.1, 0.25, 0.3], neptune: [0.08, 0.15, 0.4], jupiter: [0.12, 0.1, 0.07], saturn: [0.12, 0.1, 0.06],
};
/** Which bodies can throw a shadow on which. */
const OCCLUDERS: Partial<Record<BodyId, BodyId[]>> = {
  earth: ['moon'], moon: ['earth'], jupiter: ['io', 'europa', 'ganymede', 'callisto'],
  io: ['jupiter'], europa: ['jupiter'], ganymede: ['jupiter'], callisto: ['jupiter'],
  saturn: ['titan'], titan: ['saturn'], pluto: ['charon'], charon: ['pluto'], mars: ['phobos'], phobos: ['mars'], deimos: ['mars'],
};
const SUN_COLOR = new THREE.Color(1, 0.93, 0.8);

/** Drawn radius in km. The Sun grows less, or it would swallow Mercury. */
export function shownRadius(b: BodyInfo, enlarge: number): number {
  return b.radiusKm * (b.id === 'sun' ? Math.min(enlarge, 1 + Math.sqrt(enlarge - 1) * 0.75) : enlarge);
}
/** Moons are hidden when planets are drawn hugely bigger than life; there is no honest place to put them. */
export const moonsHidden = (enlarge: number): boolean => enlarge > 100;

/** Saturn's rings, or the same around anything else. */
export function makeRings(): THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial> {
  const [inner, outer] = [RING_IN, RING_OUT];
  const m = new THREE.Mesh(new THREE.RingGeometry(inner * 0.998, outer * 1.002, 160, 1), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: { uMap: { value: plain('#000000', 0) }, uSun: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector4() }, uN: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vAt; varying vec3 vPos;
      void main() { vAt = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 vAt; varying vec3 vPos; uniform sampler2D uMap; uniform vec3 uSun, uN; uniform vec4 uC;
      void main() {
        #include <logdepthbuf_fragment>
          // Many fine ringlets can share a pixel, so average across it. That softens the two edges as well.
          float vR = length(vAt), wide = fwidth(vR);
          vec4 t = vec4(0.0);
          for (int i = 0; i < 9; i++) {
            float x = (vR + (float(i) - 4.0) / 9.0 * wide - ${inner.toFixed(5)}) / ${(outer - inner).toFixed(5)};
            if (x > 0.0 && x < 1.0) { vec4 c = textureLod(uMap, vec2(x, 0.5), 0.0); t += vec4(c.rgb * c.a, c.a); }
          }
          if (t.a <= 0.0) discard;
          t = vec4(t.rgb / t.a, t.a / 9.0);
          vec3 l = normalize(uSun - vPos), q = uC.xyz - vPos;
        float along = dot(q, l), miss = length(q - l * along);
        float shade = along > 0.0 ? smoothstep(uC.w * 0.985, uC.w * 1.01, miss) : 1.0;
        bool lit = dot(uN, l) * dot(uN, -vPos) > 0.0;
        gl_FragColor = vec4(t.rgb * (0.04 + shade * (lit ? 1.0 : 0.35)), t.a);
        #include <colorspace_fragment>
      }`,
  }));
  whenSeen(m, { uMap: '2k_saturn_ring_alpha.png' }, RING_OUT);
  m.frustumCulled = false;
  m.renderOrder = ORDER.transparent;
  m.matrixAutoUpdate = false;
  return m;
}
/** Set rings round a ball of radius `r` km at `at`, in its equator, lit from `sun` and shadowed by the ball. */
export function placeRings(m: ReturnType<typeof makeRings>, s: Spin, at: THREE.Vector3, r: number, sun: THREE.Vector3): void {
  m.matrix.makeBasis(v3(s.prime), v3(cross(s.pole, s.prime)), v3(s.pole)).scale(new THREE.Vector3(r, r, r)).setPosition(at);
  m.matrixWorldNeedsUpdate = true;
  const u = m.material.uniforms;
  (u.uSun!.value as THREE.Vector3).copy(sun);
  (u.uC!.value as THREE.Vector4).set(at.x, at.y, at.z, r);
  (u.uN!.value as THREE.Vector3).copy(v3(s.pole));
}

export class BodyLayer implements Layer {
  readonly object = new THREE.Group();
  readonly globes = new Map<BodyId, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.ShaderMaterial>;
  private readonly glare = makeGlare(SUN_COLOR);
  private readonly dots = new DotCloud(BODIES.length);
  private readonly colors = BODIES.map((b) => new THREE.Color(b.color).lerp(new THREE.Color('white'), 0.25));
  /** Angular radius in pixels of each body, for labels and picking. */
  readonly pxRadius = new Map<BodyId, number>();

  constructor(quality: Quality) {
    BODIES.forEach((b, i) => {
      const m = b.id === 'sun' ? makeStarBall(SUN_COLOR, quality, b.texture)
        : makeGlobe({ color: b.color, texture: b.texture, air: AIR[b.id], earth: b.id === 'earth', rings: b.id === 'saturn', seed: i * 7.3 }, quality);
      this.globes.set(b.id, m);
      this.object.add(m);
    });
    this.ring = makeRings();
    this.object.add(this.ring, this.glare, this.dots.object);
  }

  update(f: Frame): void {
    const e = f.options.enlarge;
    const sun = toRender(f.pos.get('sun')!, f.eye);
    const mat = new THREE.Matrix4();
    const standing = f.site?.site.kind === 'body' ? f.site.site.body : null;
    BODIES.forEach((b, i) => {
      const p = f.pos.get(b.id)!;
      const rp = toRender(p, f.eye);
      const r = shownRadius(b, e) * (b.id === 'moon' ? f.options.moonScale : 1);
      const d = rp.length();
      const px = Math.asin(Math.min(1, r / d)) / f.radPerPx;
      this.pxRadius.set(b.id, px);
      const hidden = b.id === standing || (f.options.only !== null && !f.options.only.includes(b.id)) || (b.kind === 'moon' && moonsHidden(e));
      const g = this.globes.get(b.id)!;
      g.visible = !hidden && px > 0.35;
      if (g.visible) {
        spinMatrix(f.spin.get(b.id)!, mat);
        g.matrix.copy(mat).scale(new THREE.Vector3(r, r, r)).setPosition(rp);
        g.matrixWorldNeedsUpdate = true;
        const u = g.material.uniforms;
        if (b.id === 'sun') u.uTime!.value = f.t;
        else {
          (u.uSun!.value as THREE.Vector3).copy(sun);
          const light = u.uLight!.value as THREE.Vector3;
          light.set(1, 1, 1);
          if (standing === 'earth' && f.site && f.options.atmosphere) {
            const c = airTint(altAz(f.site.state, sub(p, f.eye)).alt);
            // Keep the colour but soften the dimming, as eyes and cameras do by adapting.
            light.set(...c).multiplyScalar(c[0] ** -0.65);
          }
          // Shadows only make sense at true scale.
          const occ = e === 1 ? OCCLUDERS[b.id] ?? [] : [];
          for (let k = 0; k < MAX_OCC; k++) {
            const o = occ[k];
            const v = (u.uOcc!.value as THREE.Vector4[])[k]!;
            if (!o) { v.w = 0; continue; }
            const op = toRender(f.pos.get(o)!, f.eye);
            v.set(op.x, op.y, op.z, BODY[o].radiusKm);
            // Sunlight bent through Earth's air turns the eclipsed Moon red: every sunset at once.
            if (o === 'earth') (u.uOccGlow!.value as THREE.Vector3[])[k]!.set(0.17, 0.035, 0.012);
          }
        }
      }
      const isSun = b.id === 'sun';
      const mag = isSun ? sunMagFrom(Math.max(1e-6, f.sunDist)) : reflectedMag(f.eye, p, b.radiusKm, b.albedo);
      const ground = f.view.mode === 'surface';
      // In space, planets keep a small marker so you can find them. From the ground, only what the eye would see.
      const near = b.kind === 'moon' ? dist(f.eye, p) < 0.4 : f.sunDist < 3000;
      const marker = !ground && near && f.options.bodyNames && !isSun ? THREE.MathUtils.clamp(1.6 - px / 3, 0, 1) * (b.kind === 'moon' ? 0.6 : 1) : 0;
      // The dot stands in for the globe only while the globe is too small to see.
      const limit = ground ? f.limitMag : 6.5;
      this.dots.set(i, rp, isSun ? mag : Math.max(mag, limit - 13), this.colors[i]!, marker, !hidden && px < 3);
    });
    this.dots.commit(f.view.mode === 'surface' ? f.limitMag : 6.5, f.pixelRatio);

    const sat = this.globes.get('saturn')!;
    const satR = shownRadius(BODY.saturn, e);
    this.ring.visible = this.globes.get('saturn')!.visible;
    if (this.ring.visible) {
      const s = f.spin.get('saturn')!;
      const rp = toRender(f.pos.get('saturn')!, f.eye);
      placeRings(this.ring, s, rp, satR, sun);
      const su = sat.material.uniforms;
      (su.uRing!.value as THREE.Vector4).set(...s.pole, satR);
      (su.uRingAt!.value as THREE.Vector3).copy(rp);
    }

    // Glare: a fixed multiple of the disc close up, with a floor in pixels far away.
    const sunPx = this.pxRadius.get('sun')!;
    const cov = f.site?.covered ?? 0;
    const corona = THREE.MathUtils.smoothstep(cov, 0.985, 1);
    const wantPx = Math.max(sunPx * 5, Math.min(130, 24 + 60 / Math.max(0.3, Math.sqrt(f.sunDist))));
    const size = wantPx * f.radPerPx * sun.length();
    this.glare.visible = f.sunDist < 3000 && !(standing === 'moon' && cov > 0.97);
    this.glare.position.copy(sun);
    this.glare.quaternion.copy(f.camera.quaternion);
    this.glare.scale.setScalar(size);
    const gu = this.glare.material.uniforms;
    gu.uDisc!.value = Math.max(0.02, sunPx / wantPx);
    gu.uCorona!.value = corona;
    gu.uGain!.value = (1 - 0.75 * cov * (1 - corona)) * THREE.MathUtils.clamp(1.3 - Math.log10(Math.max(1, f.sunDist)) * 0.4, 0, 1);
  }
}

const ORBIT_PTS = 360;
/** Orbits as true ellipses, rebuilt around the eye each frame and densest at the planet so the line meets it. */
export class OrbitLayer implements Layer {
  readonly object = new THREE.Group();
  private readonly lines = new Map<BodyId, THREE.Line<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  private readonly cache = new Map<BodyId, { ms: number; orbit: Orbit }>();
  /** Extra emphasis for one body's orbit. */
  highlight: BodyId | null = null;

  constructor() {
    for (const b of BODIES) {
      if (b.id === 'sun') continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((ORBIT_PTS + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const s = new Float32Array(ORBIT_PTS + 1);
      for (let i = 0; i <= ORBIT_PTS; i++) s[i] = i / ORBIT_PTS;
      g.setAttribute('along', new THREE.BufferAttribute(s, 1));
      const l = new THREE.Line(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uColor: { value: new THREE.Color(b.color) }, uAlpha: { value: 0.5 } },
        vertexShader: /* glsl */ `
          #include <common>
          #include <logdepthbuf_pars_vertex>
          attribute float along; varying float vS; void main() { vS = along; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
          #include <logdepthbuf_vertex>
          }`,
        fragmentShader: /* glsl */ `
          #include <common>
          #include <logdepthbuf_pars_fragment>
          varying float vS; uniform vec3 uColor; uniform float uAlpha;
          void main() {
            #include <logdepthbuf_fragment>
            // Brightest just behind the body, so the line shows which way it is going.
            gl_FragColor = vec4(uColor, uAlpha * mix(0.28, 1.0, pow(1.0 - vS, 2.5)));
            #include <colorspace_fragment>
          }`,
      }));
      l.frustumCulled = false;
      l.renderOrder = ORDER.orbits;
      this.lines.set(b.id, l);
      this.object.add(l);
    }
  }
  private orbit(id: BodyId, ms: number): Orbit {
    const c = this.cache.get(id);
    // Orbits drift slowly; the Moon's fastest.
    if (c && Math.abs(c.ms - ms) < (BODY[id].parent ? 0.05 : 5) * 86400000) return c.orbit;
    const orbit = osculatingOrbit(id, ms);
    this.cache.set(id, { ms, orbit });
    return orbit;
  }
  update(f: Frame): void {
    const on = f.options.orbits && f.view.mode === 'orbit' && f.sunDist < 20000;
    this.object.visible = on;
    if (!on) return;
    for (const [id, line] of this.lines) {
      const b = BODY[id];
      const parentPos = b.parent ? f.pos.get(b.parent)! : ([0, 0, 0] as Vec3);
      const o = this.orbit(id, f.ms);
      const eyeD = dist(f.eye, parentPos);
      const size = b.parent ? o.a * moonStretch(o.a, b, f.options.enlarge) : o.a;
      let alpha = f.options.only && !f.options.only.includes(id) ? 0 : 0.75;
      if (b.parent) {
        if (moonsHidden(f.options.enlarge)) alpha = 0;
        alpha *= 1 - THREE.MathUtils.smoothstep(eyeD, size * 30, size * 90);
      }
      // Fade big orbits when you are close to something small, or they slice across the view.
      else alpha *= 0.25 + 0.75 * THREE.MathUtils.smoothstep(f.pose.scale, o.a * 0.002, o.a * 0.15);
      if (this.highlight === id) alpha = Math.max(alpha, 1);
      line.visible = alpha > 0.01;
      if (!line.visible) continue;
      line.material.uniforms.uAlpha!.value = alpha;
      const cur = sub(f.pos.get(id)!, parentPos);
      const E0 = this.anomaly(o, f.ms);
      const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const k = size / o.a;
      const base = orbitPointE(o, E0);
      const fix = sub(cur, [base[0] * k, base[1] * k * f.options.tilt, base[2] * k]);
      for (let i = 0; i <= ORBIT_PTS; i++) {
        const p = orbitPointE(o, E0 - bunch(i / ORBIT_PTS) * 2 * Math.PI);
        // Nudge by the tiny gap between the ellipse and the true position, fading round the orbit.
        const w = 1 - Math.sin(Math.PI * (i / ORBIT_PTS));
        attr.setXYZ(
          i,
          (parentPos[0] + p[0] * k + fix[0] * w - f.eye[0]) * KM_PER_AU,
          (parentPos[1] + p[1] * k * f.options.tilt + fix[1] * w - f.eye[1]) * KM_PER_AU,
          (parentPos[2] + p[2] * k + fix[2] * w - f.eye[2]) * KM_PER_AU,
        );
      }
      attr.needsUpdate = true;
    }
  }
  private anomaly(o: Orbit, ms: number): number {
    const days = (ms - Date.UTC(2000, 0, 1, 12)) / 86400000;
    return solveKepler(o.M0 + Math.sqrt(o.gm / o.a ** 3) * (days - o.epoch), o.e);
  }
}
/** 0..1 to 0..1, slow at both ends: puts most points next to the body. */
const bunch = (x: number): number => (x < 0.5 ? 0.5 * (2 * x) ** 2.6 : 1 - 0.5 * (2 - 2 * x) ** 2.6);

/** How far out to draw a moon when bodies are enlarged, as a multiple of its true distance. Exactly 1 at true scale. */
export function moonStretch(trueDist: number, moon: BodyInfo, enlarge: number): number {
  if (enlarge <= 1 || !moon.parent) return 1;
  const R = BODY[moon.parent].radiusKm / KM_PER_AU;
  const p = 1 / (1 + 0.35 * Math.log10(enlarge));
  return Math.max(1, (R * enlarge * (1 + (trueDist / R - 1) ** p)) / trueDist);
}

/** Displayed position: true, except for the labelled exaggerations. */
export function shownPosition(id: BodyId, truePos: Map<BodyId, Vec3>, enlarge: number, tilt: number): Vec3 {
  const b = BODY[id];
  const p = truePos.get(id)!;
  if (!b.parent) return tilt === 1 ? p : [p[0], p[1] * tilt, p[2]];
  const parent = truePos.get(b.parent)!;
  const off = sub(p, parent);
  const k = moonStretch(Math.hypot(...off), b, enlarge);
  return add(shownPosition(b.parent, truePos, enlarge, tilt), [off[0] * k, off[1] * k * tilt, off[2] * k]);
}
