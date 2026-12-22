import * as THREE from 'three';
import { ARMS, GALAXY, LOCAL_ARM, sampleGalaxy } from '../core/galaxy';
import { GAL_AXES_WORLD, SUN_GC } from '../core/frames';
import { dist, type Vec3 } from '../core/vec';
import type { Frame, Layer, Quality } from './frame';
import { aimFullscreen, fullscreen, NOISE, ORDER, skyMaterial, v3 } from './util';

const f = (x: number) => x.toFixed(6);

/** GLSL twin of core/galaxy.ts, built from the same constants, plus noise for clumps and dust lanes. */
const GALAXY_GLSL = /* glsl */ `
${Object.entries(GALAXY).map(([k, v]) => `#define G_${k} ${f(v)}`).join('\n')}
uniform mat3 uToGal; uniform vec3 uEyeGc; uniform float uDust;
${NOISE}
float armNear(float u, float r180, float R) {
  float turn = 6.2831853 * G_ARM_TAN;
  float d = u - log(r180); d -= turn * floor(d / turn + 0.5);
  float s = d * R / G_ARM_W; return exp(-0.5 * s * s);
}
float armStrength(vec2 p) {
  float R = max(length(p), 0.1), phi = atan(p.y, p.x);
  float u = log(R) - (phi - 3.14159265) * G_ARM_TAN, best = 0.0;
  ${ARMS.map((a) => `best = max(best, ${f(a.strength)} * armNear(u, ${f(a.r)}, R));`).join('\n  ')}
  float ps = phi < 0.0 ? phi + 6.2831853 : phi;
  float s = (log(R) - (ps - 3.14159265) * G_ARM_TAN - ${f(Math.log(LOCAL_ARM.r))}) * R / G_ARM_W;
  float dp = (3.14159265 - abs(phi)) / ${f(LOCAL_ARM.halfAngle)};
  best = max(best, ${f(LOCAL_ARM.strength)} * exp(-0.5 * s * s - dp * dp));
  return best * clamp((R - 2.2) / 1.5, 0.0, 1.0);
}
// x: old light, y: young light, z: dust, w: glowing gas
vec4 galaxy(vec3 p, float detail) {
  float R = length(p.xy), z = abs(p.z);
  float edge = 1.0 - smoothstep(G_DISC_EDGE - 3.0, G_DISC_EDGE + 1.0, R);
  // Stir the arms so they are ragged rather than drawn with a compass.
  float w1 = vnoise(p * 0.7 + 3.0) - 0.5, w2 = vnoise(p * 1.9 + 9.0) - 0.5;
  float arm = armStrength(p.xy * (1.0 + 0.10 * w1 + 0.045 * w2));
  float disc = exp(-R / G_DISC_R) * edge;
  float c = cos(G_BAR_ANGLE), s = sin(G_BAR_ANGLE);
  vec3 b = vec3((-p.x * c + p.y * s) / G_BAR_X, (p.x * s + p.y * c) / G_BAR_Y, p.z / G_BAR_Z);
  float bar = exp(-1.5 * length(b));
  float inner = smoothstep(1.5, 4.0, R);
  // Billowing clouds: warp the noise so lanes fray and fork instead of lying in a straight band.
  vec3 wp = p * vec3(1.7, 1.7, 3.6) + 1.3 * vec3(w1, w2, w1 - w2);
  float n = fbm(wp, detail > 0.5 ? 6 : 3);
  float lanes = smoothstep(0.42, 0.68, n);
  // Clouds wander above and below the plane rather than sitting exactly on it.
  float zd = abs(p.z - 0.07 * (vnoise(p * 1.3 + 60.0) - 0.5) * 2.0);
  float clump = smoothstep(0.45, 0.75, vnoise(p * 3.1 + 40.0));
  // Dust sits on the inner edge of each arm.
  float inArm = armStrength(p.xy * 1.05);
  return vec4(
    disc * exp(-z / G_DISC_Z) * (1.0 + 0.6 * arm) + G_BAR_LUM * bar,
    disc * exp(-z / G_YOUNG_Z) * inner * (0.15 + G_ARM_BOOST * arm * (0.45 + 1.1 * clump)),
    exp(-R / G_DUST_R) * edge * exp(-zd / G_DUST_Z) * (0.35 + 0.65 * inner) * (0.45 + inArm) * (0.05 + 3.4 * lanes),
    disc * exp(-z / 0.06) * inner * arm * smoothstep(0.66, 0.8, vnoise(p * 4.3 + 80.0)));
}
vec3 marchGalaxy(vec3 dirWorld, float jitter, int steps, float detail) {
  vec3 o = uEyeGc, d = normalize(uToGal * dirWorld);
  // Clip to a slab around the disc.
  const float H = 2.2, RM = 16.0;
  float t0 = 0.0, t1 = 5000.0;
  if (abs(d.z) > 1e-5) {
    float a = (-H - o.z) / d.z, b = (H - o.z) / d.z;
    t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b));
  } else if (abs(o.z) > H) return vec3(0.0);
  float A = dot(d.xy, d.xy), B = dot(o.xy, d.xy), C = dot(o.xy, o.xy) - RM * RM, D = B * B - A * C;
  if (A > 1e-9) { if (D < 0.0) return vec3(0.0); D = sqrt(D); t0 = max(t0, (-B - D) / A); t1 = min(t1, (-B + D) / A); }
  if (t1 <= t0) return vec3(0.0);
  // Inside the disc, nearby dust matters most, so bunch the samples close in.
  float inside = t0 <= 0.0 ? 2.0 : 1.0;
  vec3 col = vec3(0.0), T = vec3(1.0);
  float prev = t0;
  for (int i = 0; i < 160; i++) {
    if (i >= steps) break;
    float s = (float(i) + jitter) / float(steps), e = float(i + 1) / float(steps);
    float next = t0 + (t1 - t0) * pow(e, inside), t = t0 + (t1 - t0) * pow(s, inside);
    vec4 g = galaxy(o + d * t, detail);
    float dt = next - prev; prev = next;
    vec3 emit = g.x * vec3(1.0, 0.82, 0.62) + g.y * vec3(0.44, 0.68, 1.15) * 1.25 + g.w * vec3(1.6, 0.35, 0.5);
    // Blue light is absorbed more than red, which is why dimmed starlight looks brown.
    vec3 ext = g.z * uDust * vec3(1.7, 2.05, 2.5) * 1.9;
    vec3 Ts = exp(-ext * dt);
    col += T * emit * dt * Ts; T *= Ts;
    if (T.r < 0.01) break;
  }
  return col;
}
// Dither away banding in very dark gradients.
float dither(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

const TONE = /* glsl */ `
vec3 tone(vec3 c, float k) { c = 1.0 - exp(-c * k); return c; }
`;

const STEPS: Record<Quality, { live: number; bake: number; face: number; div: number }> = {
  low: { live: 28, bake: 40, face: 256, div: 5 },
  medium: { live: 44, bake: 72, face: 512, div: 3 },
  high: { live: 72, bake: 120, face: 1024, div: 2 },
};

/**
 * The Milky Way. One volume seen two ways: from inside it is the stripe in the
 * sky, from outside it is a spiral. While the eye is nearly still the volume is
 * baked to a cube map, a face at a time; while it moves it is marched live.
 */
export class GalaxyLayer implements Layer {
  readonly object = new THREE.Group();
  private readonly q;
  private readonly cube: THREE.WebGLCubeRenderTarget;
  private readonly live: THREE.WebGLRenderTarget;
  private readonly march;
  private readonly liveQuad;
  private readonly skyQuad;
  private readonly bakeScene = new THREE.Scene();
  private readonly liveScene = new THREE.Scene();
  private readonly bakeCam = new THREE.PerspectiveCamera(90, 1, 0.1, 10);
  private readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private bakedAt: Vec3 | null = null;
  private bakedDust = -1;
  private bakingAt: Vec3 = [0, 0, 0];
  private bakingDust = 1;
  private face = 0;
  private lastEye: Vec3 = [0, 0, 0];
  private stillFor = 0;
  /** True once the sky on show is final. Lets tests wait for it. */
  settled = false;

  constructor(private readonly renderer: THREE.WebGLRenderer, quality: Quality) {
    this.q = STEPS[quality];
    const rt = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.cube = new THREE.WebGLCubeRenderTarget(this.q.face, rt);
    this.live = new THREE.WebGLRenderTarget(16, 16, rt);
    // World axes to galactic axes: rows are the galactic axes in world coordinates.
    const [a, b, c] = GAL_AXES_WORLD;
    const toGal = new THREE.Matrix3().set(...a, ...b, ...c);
    const shared = { uToGal: { value: toGal }, uEyeGc: { value: v3(SUN_GC) }, uDust: { value: 1 } };
    const frag = (steps: number, detail: number) => /* glsl */ `
      precision highp float; varying vec3 vDir;
      ${GALAXY_GLSL}
      void main() { gl_FragColor = vec4(marchGalaxy(vDir, dither(gl_FragCoord.xy), ${steps}, ${f(detail)}), 1.0); }`;
    this.march = fullscreen(frag(this.q.live, 0), shared, { blending: THREE.NoBlending });
    this.liveScene.add(this.march);
    this.bakeScene.add(fullscreen(frag(this.q.bake, 1), shared, { blending: THREE.NoBlending }));

    const draw = (sample: string, uniforms: Record<string, THREE.IUniform>) => {
      const m = fullscreen(/* glsl */ `
        varying vec3 vDir; varying vec2 vUv; uniform float uGain, uSpan, uFloor;
        ${sample} ${TONE}
        float dth(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        void main() {
          gl_FragColor = vec4(sampleSky(), 1.0);
          // Contrast against the dark sky: a soft toe, so the band fades out instead of ending at an edge.
          float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15)) + 1e-5;
          gl_FragColor.rgb = tone(gl_FragColor.rgb * (lum / (lum + uFloor)), uGain);
          // Faint light is seen without much colour: rods, not cones.
          float grey = dot(gl_FragColor.rgb, vec3(0.3, 0.55, 0.15));
          gl_FragColor.rgb = mix(vec3(grey) * vec3(0.93, 0.98, 1.1), gl_FragColor.rgb, 1.0 - 0.5 * min(1.0, uFloor / 0.5)) * uSpan;
          #include <colorspace_fragment>
          gl_FragColor.rgb += (dth(gl_FragCoord.xy) - 0.5) / 255.0;
        }`, { uGain: { value: 1 }, uSpan: { value: 1 }, uFloor: { value: 0 }, ...uniforms });
      m.renderOrder = ORDER.galaxy;
      this.object.add(m);
      return m;
    };
    this.liveQuad = draw('uniform sampler2D uTex; vec3 sampleSky() { return texture2D(uTex, vUv).rgb; }', { uTex: { value: this.live.texture } });
    // three's cube cameras flip x; the bake below uses the same convention.
    this.skyQuad = draw('uniform samplerCube uTex; vec3 sampleSky() { return textureCube(uTex, vDir).rgb; }', { uTex: { value: this.cube.texture } });

    // Individual stars, so the disc has grain and parallax when you fly through it.
    const n = { low: 40000, medium: 110000, high: 220000 }[quality];
    const s = sampleGalaxy(n, 42);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
    g.setAttribute('young', new THREE.BufferAttribute(s.young, 1));
    this.points = new THREE.Points(g, skyMaterial({
      uniforms: { uFromGal: { value: toGal.clone().transpose() }, uEyeGc: shared.uEyeGc, uAlpha: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float young; uniform mat3 uFromGal; uniform vec3 uEyeGc; uniform float uAlpha, uScale; varying vec4 vC;
        void main() {
          vec3 rel = uFromGal * (position - uEyeGc); float d = max(length(rel), 1e-4);
          float r = fract(sin(dot(position, vec3(12.9, 78.2, 37.7))) * 43758.5);
          vC = vec4(mix(vec3(1.0, 0.82, 0.6), vec3(0.62, 0.77, 1.0), young), uAlpha * (0.25 + 0.75 * r * r) * clamp(9.0 / d, 0.12, 1.0));
          gl_PointSize = clamp(uScale * (1.0 + 2.5 * r * r * r) * clamp(4.0 / d, 0.7, 2.0), 1.0, 6.0);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: /* glsl */ `varying vec4 vC; void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1.0, 0.2, r)); }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = ORDER.galaxy + 1;
    this.object.add(this.points);
  }

  update(fr: Frame): void {
    this.object.visible = fr.options.galaxy;
    if (!fr.options.galaxy) { this.settled = true; return; }
    const u = this.march.material.uniforms;
    const dust = fr.options.dust ? 1 : 0;
    const moved = dist(fr.eyeGc, this.lastEye);
    this.lastEye = fr.eyeGc;
    this.stillFor = moved < 1e-5 ? this.stillFor + fr.dt : 0;

    // 20 pc of parallax is invisible in a glow made of things hundreds of pc away.
    const stale = !this.bakedAt || dist(fr.eyeGc, this.bakedAt) > 0.02 || this.bakedDust !== dust;
    const far = Math.max(0, Math.abs(fr.eyeGc[2]) - 0.02);
    let useCube = !stale;
    if (stale && (this.stillFor > 0.25 || !this.bakedAt)) {
      if (this.face === 0) { (u.uEyeGc!.value as THREE.Vector3).set(...fr.eyeGc); u.uDust!.value = dust; this.bakingAt = [...fr.eyeGc]; this.bakingDust = dust; }
      this.bakeFace(this.face++);
      if (this.face === 6) {
        this.face = 0;
        // Where the bake began: the eye may have jumped since, and then this one is already stale.
        this.bakedAt = this.bakingAt;
        this.bakedDust = this.bakingDust;
        useCube = dist(fr.eyeGc, this.bakedAt) <= 0.02 && this.bakedDust === dust;
      }
    } else if (stale) this.face = 0;

    if (!useCube) {
      (u.uEyeGc!.value as THREE.Vector3).set(...fr.eyeGc);
      u.uDust!.value = dust;
      const w = Math.max(2, Math.round((fr.width * fr.pixelRatio) / this.q.div));
      const h = Math.max(2, Math.round((fr.height * fr.pixelRatio) / this.q.div));
      if (this.live.width !== w || this.live.height !== h) this.live.setSize(w, h);
      aimFullscreen(this.march.material, fr.camera);
      this.renderer.setRenderTarget(this.live);
      this.renderer.render(this.liveScene, fr.camera);
      this.renderer.setRenderTarget(null);
    }
    this.settled = useCube;
    this.skyQuad.visible = useCube;
    this.liveQuad.visible = !useCube;
    const away = Math.hypot(fr.eyeGc[0] - SUN_GC[0], fr.eyeGc[1], fr.eyeGc[2] - SUN_GC[2]);
    const outside = Math.max(THREE.MathUtils.smoothstep(far, 0.3, 4), THREE.MathUtils.smoothstep(away, 3, 14));
    const quad = useCube ? this.skyQuad : this.liveQuad;
    aimFullscreen(quad.material, fr.camera);
    // From the ground the glow is faint and vanishes in twilight; from outside we expose for the disc.
    const night = THREE.MathUtils.clamp((fr.limitMag - 3) / 3.5, 0, 1) ** 1.5;
    quad.material.uniforms.uGain!.value = 0.42 + 0.5 * outside;
    quad.material.uniforms.uFloor!.value = 0.55 * (1 - outside);
    // Dimmer still behind the planets, where it is only a backdrop.
    quad.material.uniforms.uSpan!.value = night * (fr.options.orbits && outside === 0 ? 0.3 : 0.72 + 0.28 * outside);
    // From another galaxy the points would pile up into a white blot.
    const alpha = 0.42 * THREE.MathUtils.smoothstep(away, 0.4, 3) * (1 - 0.85 * THREE.MathUtils.smoothstep(away, 60, 400));
    this.points.visible = alpha > 0.01;
    this.points.material.uniforms.uAlpha!.value = alpha;
    this.points.material.uniforms.uScale!.value = fr.pixelRatio;
  }

  /** The baked sky and how it is exposed, for anything that needs to bend it. */
  get sky(): { texture: THREE.CubeTexture; ready: boolean; gain: number; floor: number; span: number } {
    const u = this.skyQuad.material.uniforms;
    return { texture: this.cube.texture, ready: this.settled && this.skyQuad.visible, gain: u.uGain!.value as number, floor: u.uFloor!.value as number, span: u.uSpan!.value as number };
  }

  private bakeFace(i: number): void {
    // Matches WebGL cube face conventions: textureCube(dir) returns the ray marched along dir.
    const dirs: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const ups: Vec3[] = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
    this.bakeCam.up.set(...ups[i]!);
    this.bakeCam.lookAt(...dirs[i]!);
    this.bakeCam.updateMatrixWorld();
    aimFullscreen((this.bakeScene.children[0] as THREE.Mesh).material as THREE.ShaderMaterial, this.bakeCam);
    this.renderer.setRenderTarget(this.cube, i);
    this.renderer.render(this.bakeScene, this.bakeCam);
    this.renderer.setRenderTarget(null);
  }
}
