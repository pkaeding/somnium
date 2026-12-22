import * as THREE from 'three';
import { closeness, sampleKing, sampleSpiral, skyFrame, smudgeVisibility, type SpiralLook } from '../core/deepsky';
import { galactocentricToWorld } from '../core/frames';
import { rng } from '../core/galaxy';
import type { StarCatalog } from '../core/stars';
import { apparentMag, kelvinToRgb, starPos } from '../core/stars';
import { AU_PER_LY, AU_PER_PC, DEG } from '../core/units';
import { dist, dot, len, scale, sub, type Vec3 } from '../core/vec';
import type { TargetRef } from '../core/view';
import { DEEP_SKY, deepPos, deepTarget, type DeepSky } from '../data/deepsky';
import type { Frame, Layer, Quality } from './frame';
import type { Label } from './labels';
import { fullscreen, NOISE, ORDER, skyMaterial, STAR_LOOK, STAR_SPRITE } from './util';

const PC_PER_LY = AU_PER_LY / AU_PER_PC;
const g = (x: number) => x.toFixed(5);
const vec = (v: Vec3 | readonly number[]) => `vec3(${v.map((x) => g(x)).join(', ')})`;

// Shapes here are looked at closely and still, which shows up the lattice in the cheap shared hash. Integers do better.
const BAKE_NOISE = NOISE.replace(/float hash31.*\n/, `float hash31(vec3 p) {
  uvec3 q = uvec3(ivec3(floor(p + 0.5)) + 32768) * uvec3(1597334673u, 3812015801u, 2798796415u); uint h = (q.x ^ q.y ^ q.z) * 1597334673u; h ^= h >> 16; h *= 2246822519u; h ^= h >> 13;
  return float(h) / 4294967295.0;
}\n`);

/** Resolution and effort. Disc galaxies are flat, so they spend their voxels across the disc. */
const TIERS: Record<Quality, { cloud: number; disc: number; discDepth: number; steps: number; perFrame: number; stars: number }> = {
  low: { cloud: 72, disc: 160, discDepth: 24, steps: 30, perFrame: 6, stars: 0.35 },
  medium: { cloud: 112, disc: 224, discDepth: 32, steps: 40, perFrame: 8, stars: 1 },
  high: { cloud: 144, disc: 320, discDepth: 40, steps: 72, perFrame: 10, stars: 2 },
};

/**
 * Shapes. Each is GLSL filling in emission `col` and dust `dust` at p, in units of the
 * object's radius. Local x is the position angle (north by default), y east, z toward or
 * away from us, so features sit roughly where photographs show them.
 */
interface Shape { glsl: string; /** Half-size of the box. */ box: Vec3; gain: number; dust: number; disc?: boolean }

const hii = (o: { seed: number; axes: Vec3; core: Vec3; cavity: number; fall: number; inner: Vec3; outer: Vec3; extra?: string }): string => /* glsl */ `
  vec3 s = vec3(${g(o.seed)}), k = p - ${vec(o.core)};
  vec3 w = vec3(vnoise(p * 2.3 + s), vnoise(p * 2.3 + s + 31.0), vnoise(p * 2.3 + s + 57.0)) - 0.5;
  vec3 c = p * 2.6 + w * 2.2 + s, q = (p + w * 0.55) / ${vec(o.axes)};
  float n = fbm(c, 6), ridge = max(0.0, 1.0 - abs(2.0 * fbm(c * 1.9 + 9.0, 6) - 0.97) * 4.0);
  float env = smoothstep(0.95, 0.35, length(q) + (n - 0.48) * 1.3);
  float d = env * smoothstep(${g(o.cavity * 0.5)}, ${g(o.cavity * 1.4 + 0.02)}, length(k) + (n - 0.48) * 0.5) * smoothstep(0.38, 0.70, n);
  float lit = exp(-length(k) * ${g(o.fall)});
  float glow = d * (0.07 + 2.4 * lit) * (0.22 + 1.6 * ridge * ridge);
  col = glow * mix(${vec(o.outer)}, ${vec(o.inner)}, smoothstep(0.25, 0.85, lit + (n - 0.48) * 0.9));
  dust = env * smoothstep(0.50, 0.60, fbm(c * 1.25 + 77.0, 5)) * (1.0 - 0.8 * lit) * 1.4;
  ${o.extra ?? ''}`;

const RED: Vec3 = [1, 0.10, 0.13];
const ROSE: Vec3 = [1, 0.28, 0.3];

/** A dying star's shell: a barrel seen down its axis, oxygen green inside, hydrogen red outside. */
const shell = (seed: number, knots: number): string => /* glsl */ `
  float a = atan(p.y, p.x), R = length(p.xy * vec2(1.0, 1.0 + 0.12 * cos(a)));
  float wob = (fbm(vec3(cos(a), sin(a), p.z * 0.7) * 1.6 + ${g(seed)}, 4) - 0.48) * 0.16;
  float r = R + wob, z = p.z / 0.75;
  float wall = 0.58 - 0.10 * z * z, ends = smoothstep(1.0, 0.55, abs(z));
  float ring = exp(-sq((r - wall) / 0.085)) * ends;
  float inner = smoothstep(wall + 0.04, wall - 0.25, r) * ends * (0.45 + 0.8 * vnoise(p * 5.0 + 3.0));
  vec3 out_ = p / max(length(p), 0.05) * ${g(knots)}; float rays = smoothstep(0.25, 0.8, vnoise(out_ + r * 0.8));
  float halo = smoothstep(1.0, 0.6, r) * smoothstep(0.55, 0.7, r) * ends * (0.2 + 1.3 * rays * rays);
  col = ring * mix(vec3(0.75, 0.95, 0.45), vec3(1.0, 0.42, 0.18), smoothstep(wall - 0.08, wall + 0.1, r)) * (0.5 + 0.9 * rays)
      + inner * vec3(0.10, 0.42, 0.50) * 0.6 + halo * vec3(0.95, 0.16, 0.16) * 0.45;
  dust = 0.0;`;

const spiral = (o: SpiralLook, extra = ''): string => /* glsl */ `
  float R = max(length(p.xy), 0.02), phi = atan(p.y, p.x), z = abs(p.z);
  float n = fbm(p * vec3(5.0, 5.0, 9.0) + 4.0, 5), n2 = fbm(p * vec3(13.0, 13.0, 20.0) + 40.0, 4);
  float u = ${g(o.arms)} * (phi + log(R) / ${g(Math.tan(o.pitch * DEG))} + (n - 0.48) * ${g(1.2 + 3 * o.ragged)});
  float ring = ${o.ring > 0 ? `exp(-sq((R + (n - 0.48) * 0.12 - ${g(o.ring)}) / 0.055))` : '0.0'};
  float arm = max(pow(0.5 + 0.5 * cos(u), 3.0), ring), lane = max(pow(0.5 + 0.5 * cos(u + 0.75), 5.0), exp(-sq((R - ${g(o.ring - 0.05)}) / 0.03)) * ${o.ring > 0 ? '1.0' : '0.0'});
  arm *= mix(1.0, smoothstep(0.36, 0.62, n2) * 1.7, ${g(0.35 + 0.65 * o.ragged)});
  float disc = exp(-R / ${g(o.scale)}) * smoothstep(1.0, 0.72, R), out_ = smoothstep(${g(o.bulge * 0.7)}, ${g(o.bulge * 2.2 + 0.03)}, R);
  float bulge = exp(-2.4 * length(p * vec3(1.0, 1.0, 1.5)) / ${g(o.bulge)});
  vec3 old = vec3(1.0, 0.80, 0.56), blue = vec3(0.45, 0.65, 1.0);
  col = old * (disc * exp(-z / 0.022) * (0.55 + 0.35 * arm) + bulge * ${g(o.bulgeLum)} * 1.6)
      + blue * disc * exp(-z / 0.012) * out_ * arm * 2.6
      + vec3(1.0, 0.25, 0.4) * disc * exp(-z / 0.010) * out_ * arm * smoothstep(0.60, 0.72, vnoise(p * vec3(34.0, 34.0, 20.0))) * 3.0;
  dust = (lane * (0.4 + 0.6 * ${g(1 - o.ragged * 0.6)}) + 0.25) * smoothstep(0.40, 0.62, n2) * exp(-R / 0.5) * smoothstep(1.0, 0.8, R) * exp(-z / 0.010) * smoothstep(0.03, 0.10, R);
  ${extra}`;

const SHAPES: Record<string, Shape> = {
  // Brightest at the four stars of the Trapezium, opening out to the south-west in two wings.
  orion: { box: [1, 1, 1], gain: 8, dust: 5, glsl: hii({ seed: 3.1, axes: [1, 0.95, 0.8], core: [0.22, 0.06, -0.1], cavity: 0.05, fall: 3.6, inner: [0.75, 0.85, 0.9], outer: [1, 0.13, 0.17],
    extra: 'float bay = smoothstep(0.42, 0.12, length(p - vec3(0.62, 0.30, -0.3))); dust += bay * 1.2 * smoothstep(0.3, 0.6, n); col *= 1.0 - 0.7 * bay;' }) },
  carina: { box: [1, 1, 0.8], gain: 5, dust: 6, glsl: hii({ seed: 12.7, axes: [1, 0.95, 0.7], core: [0.12, 0.1, 0], cavity: 0.08, fall: 2.4, inner: [0.95, 0.75, 0.55], outer: RED,
    extra: 'float v = min(abs(p.x * 0.8 + p.y * 0.75 + 0.25 + w.x * 0.5), abs(p.x * 0.85 - p.y * 0.6 + 0.28 + w.y * 0.5)); dust += 1.6 * smoothstep(0.13, 0.02, v) * env * smoothstep(0.5, -0.1, p.x);' }) },
  // Three columns reach up from the south-east toward the hot stars, bright along their tips.
  eagle: { box: [1, 1, 0.8], gain: 5, dust: 6, glsl: hii({ seed: 21.3, axes: [1, 0.8, 0.7], core: [0.28, -0.12, 0], cavity: 0.2, fall: 2.3, inner: [0.7, 0.85, 0.6], outer: [1, 0.13, 0.17],
    extra: /* glsl */ `for (int i = 0; i < 3; i++) {
      float f = float(i); vec3 foot = vec3(-0.62, 0.42 - 0.20 * f, -0.12 + 0.10 * f), tip = vec3(0.10 - 0.13 * f, 0.10 - 0.13 * f, -0.05 + 0.05 * f), ax = tip - foot;
      vec3 e = p + w * 0.13; float t = clamp(dot(e - foot, ax) / dot(ax, ax), 0.0, 1.0);
      float m = length(e - foot - ax * t) - mix(0.12, 0.035, t) * (0.7 + 0.8 * n);
      float body = smoothstep(0.02, -0.02, m) * smoothstep(0.0, 0.4, t); dust = max(dust * (1.0 - body), body * 3.0); col *= 1.0 - body;
      col += vec3(1.0, 0.62, 0.36) * smoothstep(0.035, 0.0, abs(m)) * t * t * 1.0;
    }` }) },
  lagoon: { box: [1, 1, 0.7], gain: 5, dust: 6, glsl: hii({ seed: 33.9, axes: [0.55, 1, 0.55], core: [0, -0.12, 0], cavity: 0.04, fall: 2.8, inner: [1, 0.72, 0.74], outer: RED,
    extra: 'float rift = smoothstep(0.12, 0.03, abs(p.y - 0.10 + p.x * 0.45 + w.x * 0.45)); dust += rift * env * 2.0;' }) },
  rosette: { box: [1, 1, 0.8], gain: 7, dust: 5, glsl: hii({ seed: 44.2, axes: [0.98, 0.98, 0.75], core: [0, 0, 0], cavity: 0.34, fall: 1.7, inner: ROSE, outer: RED,
    extra: 'col += vec3(0.10, 0.30, 0.34) * 0.5 * smoothstep(0.55, 0.1, length(p)) * (0.5 + n);' }) },
  // Named for its long curling arms.
  tarantula: { box: [1, 1, 0.8], gain: 6, dust: 3, glsl: hii({ seed: 58.6, axes: [1, 0.9, 0.7], core: [0, 0, 0], cavity: 0.05, fall: 4.2, inner: [0.8, 0.92, 0.95], outer: [1, 0.13, 0.17],
    extra: 'float leg = pow(max(0.0, ridge), 3.0) * smoothstep(1.0, 0.15, length(p) + (n - 0.48)); col += leg * mix(vec3(1.0, 0.35, 0.4), vec3(0.5, 0.9, 0.9), lit * 1.5) * (0.10 + 0.9 * lit);' }) },
  crab: { box: [1, 0.78, 0.78], gain: 8, dust: 1, glsl: /* glsl */ `
    vec3 q = p / vec3(0.98, 0.72, 0.72); float r = length(q);
    vec3 w = vec3(vnoise(p * 3.0), vnoise(p * 3.0 + 31.0), vnoise(p * 3.0 + 57.0)) - 0.5;
    float a = 1.0 - abs(2.0 * vnoise(p * 5.0 + w * 2.5) - 1.0), b = 1.0 - abs(2.0 * vnoise(p * 5.5 + w * 2.5 + 20.0) - 1.0), n = vnoise(p * 2.0 + 8.0);
    float web = 1.6 * pow(a * b, 8.0) + 0.5 * pow(1.0 - abs(2.0 * vnoise(p * 11.0 + w * 4.0 + 70.0) - 1.0), 7.0);
    float env = smoothstep(1.0, 0.8, r + (n - 0.5) * 0.35), skin = env * smoothstep(0.25, 0.75, r);
    col = web * skin * mix(vec3(1.0, 0.36, 0.14), vec3(0.45, 0.85, 0.45), smoothstep(0.55, 0.75, n)) * 1.5 + vec3(0.34, 0.52, 0.95) * exp(-r * r * 4.0) * (0.14 + 0.2 * vnoise(p * 6.0 + w * 3.0));
    dust = 0.0;` },
  ring: { box: [1, 1, 0.8], gain: 4, dust: 0, glsl: shell(2.7, 7) },
  helix: { box: [1, 1, 0.8], gain: 4, dust: 0, glsl: shell(8.4, 13) },
  // Folded sheets of a thin shell, brightest on two opposite sides.
  veil: { box: [1, 1, 1], gain: 11, dust: 0, glsl: /* glsl */ `
    float r = length(p); vec3 d = p / max(r, 0.01);
    float n = fbm(d * 2.0 + 5.0, 4), rad = 0.86 + (n - 0.48) * 0.5;
    float f1 = 1.0 - abs(2.0 * fbm(d * vec3(1.6, 4.5, 4.5) + 1.2 * n + 11.0, 4) - 0.97) * 2.0, f2 = 1.0 - abs(2.0 * fbm(d * vec3(2.0, 5.5, 5.5) + 1.2 * n + 50.0, 4) - 0.97) * 2.0;
    float skin = exp(-sq((r - rad) / 0.042)) * smoothstep(1.0, 0.95, r);
    float where_ = smoothstep(0.35, 0.8, abs(d.y + 0.25 * d.x) + (n - 0.48)) + 0.35 * smoothstep(0.52, 0.62, fbm(d * 1.7 + 90.0, 3));
    col = skin * where_ * (pow(max(f1, 0.0), 6.0) * vec3(1.0, 0.25, 0.22) + pow(max(f2, 0.0), 6.0) * vec3(0.22, 0.75, 0.85));
    dust = 0.0;` },
  andromeda: { box: [1, 1, 0.16], gain: 12, dust: 30, disc: true, glsl: spiral(DEEP_SKY.find((o) => o.id === 'andromeda')!.spiral!) },
  triangulum: { box: [1, 1, 0.16], gain: 12, dust: 14, disc: true, glsl: spiral(DEEP_SKY.find((o) => o.id === 'triangulum')!.spiral!) },
  m81: { box: [1, 1, 0.16], gain: 12, dust: 22, disc: true, glsl: spiral(DEEP_SKY.find((o) => o.id === 'm81')!.spiral!) },
  // The companion, NGC 5195, hangs off the end of the northern arm.
  whirlpool: { box: [1, 1, 0.16], gain: 12, dust: 30, disc: true, glsl: spiral(DEEP_SKY.find((o) => o.id === 'whirlpool')!.spiral!,
    'float comp = length(p - vec3(-0.77, -0.29, 0.05)); col += vec3(1.0, 0.78, 0.55) * 1.6 * exp(-comp / 0.045);') },
  // An off-centre bar, one stubby arm, and a scatter of pink nurseries. The Tarantula is the brightest.
  lmc: { box: [1, 1, 0.16], gain: 8, dust: 5, disc: true, glsl: /* glsl */ `
    float R = length(p.xy), z = abs(p.z), n = fbm(p * vec3(4.0, 4.0, 8.0) + 14.0, 5), n2 = fbm(p * vec3(12.0, 12.0, 20.0) + 3.0, 4);
    vec2 c = p.xy - vec2(-0.02, 0.05); float ca = cos(2.45), sa = sin(2.45); vec2 b = vec2(ca * c.x + sa * c.y, -sa * c.x + ca * c.y);
    float bar = exp(-sq(length(b / vec2(0.34, 0.095)))) * exp(-z / 0.05);
    float disc = exp(-R / 0.30) * smoothstep(1.0, 0.6, R + (n - 0.48) * 0.8) * exp(-z / 0.035);
    float patch_ = smoothstep(0.42, 0.66, n) * smoothstep(0.40, 0.62, n2);
    col = vec3(1.0, 0.86, 0.70) * (bar * 1.2 + disc * 0.45) + vec3(0.5, 0.7, 1.0) * (disc * patch_ * 2.0 + bar * 0.5)
        + vec3(1.0, 0.22, 0.34) * disc * smoothstep(0.80, 0.95, vnoise(p * vec3(26.0, 26.0, 14.0) + 5.0)) * 2.5
        + vec3(1.0, 0.35, 0.45) * 3.0 * exp(-length(p - TARANTULA) / 0.022);
    dust = disc * smoothstep(0.52, 0.66, n2) * 0.8;` },
  smc: { box: [1, 0.7, 1], gain: 6, dust: 1, glsl: /* glsl */ `
    vec3 q = p / vec3(0.95, 0.52, 0.95); float n = fbm(p * 4.0 + 24.0, 5), r = length(q - vec3(-0.12, 0.0, 0.0));
    float d = exp(-r * 5.5) * smoothstep(1.0, 0.2, length(q) + (n - 0.48) * 1.4) * (0.5 + smoothstep(0.35, 0.65, n));
    col = d * (vec3(0.95, 0.88, 0.80) * 0.5 + vec3(0.5, 0.7, 1.0) * smoothstep(0.42, 0.62, n) * 1.1)
        + vec3(1.0, 0.32, 0.45) * d * smoothstep(0.66, 0.78, vnoise(p * 15.0 + 9.0)) * 1.8;
    dust = 0.0;` },
};

/** Young or central stars that belong inside a cloud: count, core radius (of the object's radius), brightest and faintest absolute magnitude, centre. */
const INNER_STARS: Record<string, { n: number; rc: number; mag: [number, number]; at?: Vec3; kelvin: number }> = {
  orion: { n: 70, rc: 0.05, mag: [-4.5, 4], at: [0.22, 0.06, -0.1], kelvin: 22000 },
  carina: { n: 220, rc: 0.08, mag: [-7, 1], at: [0.12, 0.1, 0], kelvin: 26000 },
  eagle: { n: 110, rc: 0.09, mag: [-5.5, 3], at: [0.28, -0.12, 0], kelvin: 24000 },
  lagoon: { n: 90, rc: 0.08, mag: [-5.5, 3], at: [0, 0.2, 0], kelvin: 24000 },
  rosette: { n: 90, rc: 0.08, mag: [-5.5, 2.5], kelvin: 26000 },
  tarantula: { n: 400, rc: 0.02, mag: [-8, -2], kelvin: 30000 },
  crab: { n: 1, rc: 0.001, mag: [4.6, 4.6], kelvin: 20000 },
  ring: { n: 1, rc: 0.001, mag: [6.2, 6.2], kelvin: 30000 },
  helix: { n: 1, rc: 0.001, mag: [7, 7], kelvin: 30000 },
  double: { n: 1400, rc: 0.09, mag: [-5.5, 2.5], kelvin: 20000 },
};

/** A glowing volume: worked out once into a 3D texture, a few slices per frame, then ray marched cheaply. */
class Volume {
  readonly mesh: THREE.Mesh<THREE.BoxGeometry, THREE.ShaderMaterial>;
  private rt: THREE.WebGL3DRenderTarget | null = null;
  private slice = 0;
  private readonly depth: number;
  private readonly size: number;
  constructor(private readonly shape: Shape, quality: Quality, noise: THREE.Data3DTexture, private readonly toWorld: THREE.Matrix3) {
    const t = TIERS[quality];
    this.size = shape.disc ? t.disc : t.cloud;
    this.depth = shape.disc ? t.discDepth : t.cloud;
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), skyMaterial({
      side: THREE.BackSide,
      // Emission adds; dust holds back what is behind.
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        uTex: { value: null }, uNoise: { value: noise }, uRel: { value: new THREE.Vector3() }, uEye: { value: new THREE.Vector3() }, uToWorld: { value: toWorld },
        uBox: { value: new THREE.Vector3(...shape.box) }, uGain: { value: shape.gain }, uDust: { value: shape.dust }, uShow: { value: 0 }, uColour: { value: 1 },
      },
      vertexShader: /* glsl */ `
        uniform vec3 uRel, uBox; uniform mat3 uToWorld; varying vec3 vP;
        void main() {
          vP = position * uBox;
          // Direction is all that matters, so shrink far things into the depth range.
          vec3 w = (uRel + uToWorld * vP) / max(1.0, length(uRel));
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * w, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        precision highp sampler3D;
        uniform sampler3D uTex, uNoise; uniform vec3 uEye, uBox; uniform float uGain, uDust, uShow, uColour; varying vec3 vP;
        void main() {
          vec3 d = normalize(vP - uEye), inv = 1.0 / d;
          vec3 a = (-uBox - uEye) * inv, b = (uBox - uEye) * inv, lo = min(a, b), hi = max(a, b);
          float t0 = max(0.0, max(lo.x, max(lo.y, lo.z))), t1 = min(hi.x, min(hi.y, hi.z));
          if (t1 <= t0) discard;
          float dt = (t1 - t0) / ${g(t.steps)};
          float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          vec3 col = vec3(0.0); float T = 1.0;
          for (int i = 0; i < ${t.steps}; i++) {
            vec3 p = uEye + d * (t0 + (float(i) + j) * dt);
            vec4 s = texture(uTex, p / uBox * 0.5 + 0.5);
            // Stored as square roots, to keep faint gas smooth in eight bits.
            s *= s;
            if (s.r + s.g + s.b + s.a < 0.0004) continue;
            float n = texture(uNoise, p * 2.6).r;
            float k = 0.45 + 1.1 * n;
            col += T * s.rgb * k * dt;
            T *= exp(-s.a * k * uDust * dt);
            if (T < 0.02) break;
          }
          col = 1.0 - exp(-col * uGain);
          // Faint light is seen by the rods of the eye, which have no colour.
          float grey = dot(col, vec3(0.3, 0.5, 0.2));
          col = mix(vec3(grey) * vec3(0.92, 0.98, 1.08), col, uColour) * uShow;
          gl_FragColor = linearToOutputTexel(vec4(col, 1.0));
          gl_FragColor.a = (1.0 - T) * uShow * uColour;
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = ORDER.galaxy + 5;
    this.mesh.visible = false;
  }
  get ready(): boolean { return this.rt !== null && this.slice >= this.depth; }
  /** Fill in the next few slices. */
  bake(renderer: THREE.WebGLRenderer, n: number): void {
    if (!this.rt) {
      this.rt = new THREE.WebGL3DRenderTarget(this.size, this.size, this.depth, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
      this.bakeQuad = fullscreen(/* glsl */ `
        varying vec2 vUv; uniform float uZ;
        ${BAKE_NOISE}
        float sq(float x) { return x * x; }
        void shape(vec3 p, out vec3 col, out float dust) { ${this.shape.glsl} }
        void main() {
          vec3 p = (vec3(vUv, uZ) * 2.0 - 1.0) * ${vec(this.shape.box)}, col; float dust;
          shape(p, col, dust);
          // Nothing may touch the walls of the box, or they would show.
          vec3 e = 1.0 - abs(vec3(vUv, uZ) * 2.0 - 1.0); float wall = smoothstep(0.0, 0.06, min(e.x, min(e.y, e.z)));
          gl_FragColor = sqrt(clamp(vec4(col * 0.5, dust * 0.33) * wall, 0.0, 1.0));
        }`, { uZ: { value: 0 } }, { blending: THREE.NoBlending });
      this.bakeScene.add(this.bakeQuad);
    }
    for (let i = 0; i < n && this.slice < this.depth; i++, this.slice++) {
      this.bakeQuad!.material.uniforms.uZ!.value = (this.slice + 0.5) / this.depth;
      renderer.setRenderTarget(this.rt, this.slice);
      renderer.render(this.bakeScene, BAKE_CAM);
    }
    renderer.setRenderTarget(null);
    if (this.ready) {
      this.mesh.material.uniforms.uTex!.value = this.rt.texture;
      this.bakeQuad!.material.dispose();
      this.bakeQuad!.geometry.dispose();
      this.bakeScene.clear();
    }
  }
  private readonly bakeScene = new THREE.Scene();
  private bakeQuad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;

  /** `rel` is the centre relative to the eye in units of the radius; `show` its brightness; `colour` 0 for the naked eye, 1 for a long exposure. */
  place(rel: Vec3, show: number, colour: number): void {
    const u = this.mesh.material.uniforms;
    (u.uRel!.value as THREE.Vector3).set(...rel);
    // Into local axes: the transpose of a rotation is its inverse.
    (u.uEye!.value as THREE.Vector3).set(-rel[0], -rel[1], -rel[2]).applyMatrix3(this.toWorld.clone().transpose());
    u.uShow!.value = show;
    u.uColour!.value = colour;
  }
}
const BAKE_CAM = new THREE.PerspectiveCamera();

/** A small block of noise that tiles, for detail finer than the voxels. */
function noiseBlock(n = 48): THREE.Data3DTexture {
  const r = rng(77);
  const data = new Float32Array(n ** 3);
  for (const [cells, amp] of [[6, 0.5], [12, 0.3], [24, 0.2]] as const) {
    const lattice = Float32Array.from({ length: cells ** 3 }, () => r());
    const at = (x: number, y: number, z: number) => lattice[(x % cells) + cells * ((y % cells) + cells * (z % cells))]!;
    const s = (t: number) => t * t * (3 - 2 * t);
    let i = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
      const [px, py, pz] = [(x * cells) / n, (y * cells) / n, (z * cells) / n];
      const [ix, iy, iz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
      const [fx, fy, fz] = [s(px - ix), s(py - iy), s(pz - iz)];
      const row = (b: number, c: number) => at(ix, b, c) * (1 - fx) + at(ix + 1, b, c) * fx;
      data[i]! += amp * ((row(iy, iz) * (1 - fy) + row(iy + 1, iz) * fy) * (1 - fz) + (row(iy, iz + 1) * (1 - fy) + row(iy + 1, iz + 1) * fy) * fz);
    }
  }
  const t = new THREE.Data3DTexture(Uint8Array.from(data, (v) => v * 255), n, n, n);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** Real points in space with their own brightness, in parsecs about a centre. */
class StarCloud {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(pos: Float32Array, absMag: Float32Array, color: Float32Array) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('absMag', new THREE.BufferAttribute(absMag, 1));
    geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
    this.points = new THREE.Points(geo, skyMaterial({
      uniforms: { uRel: { value: new THREE.Vector3() }, uLimit: { value: 6.5 }, uScale: { value: 1 }, uFade: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float absMag; attribute vec3 color; uniform vec3 uRel; uniform float uLimit, uScale, uFade; varying vec4 vColor; varying float vSize;
        ${STAR_LOOK}
        void main() {
          vec3 rel = uRel + position; float d = max(length(rel), 1e-5);
          vec2 look = starLook(absMag + 5.0 * log2(d / 10.0) * 0.30103, uLimit, uScale);
          vSize = look.x; vColor = vec4(mix(vec3(1.0), color, 0.95), look.y * uFade); gl_PointSize = look.x;
          gl_Position = vColor.a <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vColor; varying float vSize;
        ${STAR_SPRITE}
        void main() {
          float s = starSprite(gl_PointCoord, vSize);
          gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), smoothstep(0.6, 1.0, s) * 0.6), s * vColor.a);
          #include <colorspace_fragment>
        }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = ORDER.stars + 1;
  }
  place(relPc: Vec3, f: Frame, fade = 1): void {
    const u = this.points.material.uniforms;
    (u.uRel!.value as THREE.Vector3).set(...relPc);
    u.uLimit!.value = f.limitMag;
    u.uScale!.value = f.pixelRatio;
    u.uFade!.value = fade;
  }
}

/** Old stars: a few red giants outshine everything, blue horizontal-branch stars sit below them, then the crowd. */
function globularCloud(o: DeepSky, n: number): StarCloud {
  const perArcmin = o.distLy * PC_PER_LY * (DEG / 60);
  const rc = o.king![0] * perArcmin;
  const pos = sampleKing(n, rc, rc * 10 ** o.king![1], 1 + o.ra);
  const r = rng(5);
  const mag = new Float32Array(n);
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const blue = r() < 0.05;
    mag[i] = blue ? 0.5 + 0.5 * r() : Math.max(-2.4, 4.2 + Math.log10(1 - r()) / 0.32);
    color.set(kelvinToRgb(blue ? 9500 : mag[i]! < 2.6 ? 4100 + 260 * (mag[i]! + 2.4) : 6100), i * 3);
  }
  return new StarCloud(pos, mag, color);
}
function innerCloud(o: DeepSky, axes: [Vec3, Vec3, Vec3], n: number): StarCloud {
  const s = INNER_STARS[o.id]!;
  const R = (o.sizeLy / 2) * PC_PER_LY;
  const local = s.n === 1 ? new Float32Array(3) : sampleKing(n, s.rc, s.rc * 9, 1 + o.ra);
  const r = rng(9);
  const mag = new Float32Array(n);
  const color = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const m = Math.max(s.mag[0], s.mag[1] + Math.log10(1 - r()) / 0.3);
    mag[i] = m;
    // The Double Cluster has a few red supergiants among the blue.
    color.set(kelvinToRgb(o.id === 'double' && i % 90 === 0 ? 3600 : s.kelvin * (0.45 + 0.55 * (s.mag[1] - m) / (s.mag[1] - s.mag[0] + 1e-6))), i * 3);
    const at = s.at ?? [0, 0, 0];
    // Its two halves lie either side of the middle, east and west.
    const p = [0, 1, 2].map((k) => local[i * 3 + k]! + at[k]! + (o.id === 'double' && k === 1 ? (i % 2 ? 0.42 : -0.42) : 0));
    for (let k = 0; k < 3; k++) local[i * 3 + k] = (axes[0][k]! * p[0]! + axes[1][k]! * p[1]! + axes[2][k]! * p[2]!) * R;
  }
  return new StarCloud(local, mag, color);
}

interface Item {
  o: DeepSky;
  pos: Vec3;
  /** Radius, AU. */
  R: number;
  axes: [Vec3, Vec3, Vec3];
  target: Extract<TargetRef, { kind: 'point' }>;
  volume: Volume | null;
  cloud: StarCloud | null;
  grain: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null;
}

/** Nebulae, clusters and other galaxies, at their true places and sizes. From home they are the faint smudges they really are. */
export class DeepSkyLayer implements Layer {
  /** Dims clouds and galaxies but not stars: 1 is as a camera shows them. */
  glow = 1;
  readonly object = new THREE.Group();
  settled = false;
  private readonly items: Item[];
  private readonly smudges: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly noise = noiseBlock();
  private readonly tier;

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly catalog: StarCatalog, private readonly quality: Quality) {
    this.tier = TIERS[quality];
    this.items = DEEP_SKY.filter((o) => o.kind !== 'black hole').map((o) => ({
      o, pos: deepPos.get(o.id)!, R: (o.sizeLy / 2) * AU_PER_LY, axes: skyFrame(o.ra, o.dec, o.pa, o.incl, o.ccw), target: deepTarget(o), volume: null, cloud: null, grain: null,
    }));
    const n = this.items.length;
    const geo = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['look', 2], ['tint', 3]] as const) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s));
    this.smudges = new THREE.Points(geo, skyMaterial({
      vertexShader: /* glsl */ `attribute vec2 look; attribute vec3 tint; varying vec4 vC;
        void main() { vC = vec4(tint, look.y); gl_PointSize = look.x; gl_Position = look.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
      fragmentShader: /* glsl */ `varying vec4 vC; void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC.rgb, vC.a * (0.35 * exp(-3.0 * r * r) + 0.65 * exp(-14.0 * r * r)) * smoothstep(1.0, 0.6, r)); }`,
    }));
    this.smudges.frustumCulled = false;
    this.smudges.renderOrder = ORDER.galaxy + 5;
    this.object.add(this.smudges);
  }

  /** Like stars with no speed on file, these are left out of other ages rather than shown standing still. */
  private shown(f: Frame): boolean { return f.options.deepSky && this.catalog.years === 0; }
  update(f: Frame): void {
    this.object.visible = this.shown(f);
    this.settled = true;
    if (!this.shown(f)) return;
    const pos = this.smudges.geometry.getAttribute('position') as THREE.BufferAttribute;
    const look = this.smudges.geometry.getAttribute('look') as THREE.BufferAttribute;
    const tint = this.smudges.geometry.getAttribute('tint') as THREE.BufferAttribute;
    let budget = this.tier.perFrame;
    this.items.forEach((it, i) => {
      const { o, R } = it;
      const rel = sub(it.pos, f.eye);
      const d = Math.max(len(rel), R * 1e-3);
      const ang = d > R ? Math.asin(R / d) : Math.PI / 2;
      const px = ang / f.radPerPx;
      const mag = apparentMag(o.mag, (d / (o.distLy * AU_PER_LY)) * 10);
      const vis = smudgeVisibility(mag, ang, f.limitMag);
      const close = closeness(d / R);
      const shape = SHAPES[o.id] ?? (o.id === 'pleiades' ? this.pleiades(it) : null);
      // Inside a galaxy its glow is only a backdrop, as the Milky Way is for us.
      const show = this.glow * Math.max(0.55 * vis, close) * (shape?.disc ? 0.1 + 0.9 * THREE.MathUtils.smoothstep(d / R, 0.15, 1.1) : 1);
      // Off screen, or too dim to matter: keep nothing and bake nothing.
      const inView = d < R * 1.8 || dot(rel, f.pose.forward) / d > Math.cos(Math.min(3, ang + (f.camera.fov * DEG * Math.max(1, f.camera.aspect)) / 1.6));

      const wantVolume = !!shape && px > 9 && show > 0.02 && inView;
      if (wantVolume && !it.volume) {
        const m = new THREE.Matrix3().set(...it.axes[0], ...it.axes[1], ...it.axes[2]).transpose();
        // The Tarantula Nebula glows at its real place in the Large Cloud, laid on the disc.
        const q = scale(sub(deepPos.get('tarantula')!, it.pos), 1 / R);
        const glsl = shape.glsl.replace('TARANTULA', vec([dot(it.axes[0], q), dot(it.axes[1], q), 0]));
        it.volume = new Volume({ ...shape, glsl }, this.quality, this.noise, m);
        this.object.add(it.volume.mesh);
      }
      if (wantVolume && !it.volume!.ready) {
        if (budget > 0) { it.volume!.bake(this.renderer, budget); budget = 0; }
        if (!it.volume!.ready) this.settled = false;
      }
      const solid = wantVolume && it.volume!.ready ? THREE.MathUtils.smoothstep(px, 9, 16) : 0;
      if (it.volume) {
        it.volume.mesh.visible = solid > 0;
        if (solid > 0) it.volume.place(scale(rel, 1 / R), show * solid, 0.25 + 0.75 * close);
      }

      // Stars that belong to it.
      const near = inView && close > 0.01;
      if (o.king) {
        // These have true brightnesses, so distance alone decides when they appear.
        // From farther off only a telescope can pick them out.
        const on = inView && (d < 2500 * AU_PER_LY || (f.options.reach !== null && px > 60));
        if (on && !it.cloud) this.object.add((it.cloud = globularCloud(o, Math.round(45000 * this.tier.stars))).points);
        if (it.cloud) { it.cloud.points.visible = on; if (on) it.cloud.place(scale(rel, 1 / AU_PER_PC), f); }
      } else if (INNER_STARS[o.id]) {
        if (near && !it.cloud) this.object.add((it.cloud = innerCloud(o, it.axes, INNER_STARS[o.id]!.n)).points);
        if (it.cloud) { it.cloud.points.visible = near; if (near) it.cloud.place(scale(rel, 1 / AU_PER_PC), f, close); }
      }
      if (o.spiral || o.id === 'lmc') {
        if (near && !it.grain) this.object.add((it.grain = this.makeGrain(it)));
        if (it.grain) {
          it.grain.visible = near;
          (it.grain.material.uniforms.uRel!.value as THREE.Vector3).set(...scale(rel, 1 / R));
          it.grain.material.uniforms.uAlpha!.value = 0.5 * close;
          it.grain.material.uniforms.uScale!.value = f.pixelRatio;
        }
      }

      // The far view: a soft patch. Globulars keep a haze of unresolved stars at their heart.
      let size = Math.max(3.2, px * 2);
      let alpha = 0.6 * vis * (1 - solid);
      if (o.king) {
        size = Math.max(3.2, px * 1.5);
        alpha = this.glow * Math.max(0.6 * vis, 0.45 * THREE.MathUtils.smoothstep(px, 4, 40)) * (1 - THREE.MathUtils.smoothstep(px, 350, 900));
      } else if (o.kind === 'open cluster' && o.id !== 'double') alpha = 0; // its real stars are in the catalogue
      if (o.id === 'double') alpha *= 1 - close;
      const c = o.king ? [1, 0.86, 0.68] : [0.86, 0.93, 1];
      const u = scale(rel, 1 / d);
      pos.setXYZ(i, u[0], u[1], u[2]);
      look.setXY(i, Math.min(1000, size) * f.pixelRatio, inView ? alpha : 0);
      tint.setXYZ(i, c[0]!, c[1]!, c[2]!);
    });
    pos.needsUpdate = look.needsUpdate = tint.needsUpdate = true;
  }

  /** Names for what can be made out from here. */
  labels(f: Frame, above: (d: Vec3) => boolean, pick: (t: TargetRef) => void): Label[] {
    if (!this.shown(f)) return [];
    const out: Label[] = [];
    const named = f.options.starNames || f.options.constellationNames;
    const goal = f.view.mode === 'orbit' && f.view.target.kind === 'point' ? f.view.target.name : '';
    for (const it of this.items) {
      const rel = sub(it.pos, f.eye);
      const d = len(rel);
      const ang = Math.asin(Math.min(1, it.R / d));
      const vis = smudgeVisibility(apparentMag(it.o.mag, (d / (it.o.distLy * AU_PER_LY)) * 10), ang, f.limitMag);
      if (it.o.name !== goal && it.o.kind !== 'galaxy' && d > 30000 * AU_PER_LY) continue;
      // A name in the middle of something that fills the view only gets in the way.
      if (ang / f.radPerPx > f.height * 0.42 || !(it.o.name === goal || (named && vis > 0.04)) || !above(rel)) continue;
      const px = ang / f.radPerPx;
      out.push({ key: `d-${it.o.id}`, text: it.o.name, dir: rel, kind: 'deep', priority: it.o.name === goal ? 97 : 48 + 6 * vis, offset: Math.max(7, Math.min(px * 0.7, 90)), onPick: () => pick(it.target) });
    }
    const home = galactocentricToWorld([0, 0, 0]);
    if (dist(home, f.eye) > 3e5 * AU_PER_LY) out.push({ key: 'milky-way', text: 'The Milky Way (home)', dir: sub(home, f.eye), kind: 'place', priority: 98, offset: 16, onPick: () => pick({ kind: 'point', name: 'The Milky Way', pos: home, min: 1, note: 'Our own galaxy, seen from outside. Everything you can see from Earth with the naked eye, apart from a few smudges, is in here.', arrive: { dist: 1.05e5 * AU_PER_LY, yaw: 0.5, pitch: 0.7 } }) });
    return out;
  }
  /** The object nearest a line of sight, given its angular offset in pixels. */
  pick(f: Frame, off: (d: Vec3) => number): TargetRef | null {
    if (!this.shown(f)) return null;
    let best: TargetRef | null = null;
    let score = 0;
    for (const it of this.items) {
      const rel = sub(it.pos, f.eye);
      const d = len(rel);
      if (d < it.R || (smudgeVisibility(apparentMag(it.o.mag, (d / (it.o.distLy * AU_PER_LY)) * 10), it.R / d, f.limitMag) < 0.04 && closeness(d / it.R) === 0)) continue;
      const s = off(rel) - Math.max(16, it.R / d / f.radPerPx);
      if (s < score) { score = s; best = it.target; }
    }
    return best;
  }

  private makeGrain(it: Item): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const look: SpiralLook = it.o.spiral ?? { arms: 1, pitch: 35, bulge: 0.02, bulgeLum: 0, scale: 0.2, ring: 0, ragged: 1 };
    const s = sampleSpiral(Math.round(60000 * this.tier.stars), look, 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
    geo.setAttribute('young', new THREE.BufferAttribute(s.young, 1));
    const m = new THREE.Matrix3().set(...it.axes[0], ...it.axes[1], ...it.axes[2]).transpose();
    const p = new THREE.Points(geo, skyMaterial({
      uniforms: { uRel: { value: new THREE.Vector3() }, uToWorld: { value: m }, uAlpha: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float young; uniform vec3 uRel; uniform mat3 uToWorld; uniform float uAlpha, uScale; varying vec4 vC;
        void main() {
          vec3 rel = uRel + uToWorld * position; float d = max(length(rel), 1e-4), r = fract(sin(dot(position, vec3(12.9, 78.2, 37.7))) * 43758.5);
          vC = vec4(mix(vec3(1.0, 0.82, 0.6), vec3(0.62, 0.77, 1.0), young), uAlpha * (0.15 + 0.85 * r * r * r) * clamp(1.6 / d, 0.15, 1.0));
          gl_PointSize = clamp(uScale * (1.0 + 2.0 * r * r * r) * clamp(0.7 / d, 0.7, 2.0), 1.0, 6.0);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: 'varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(1.0, 0.2, length(gl_PointCoord - 0.5) * 2.0)); }',
    }));
    p.frustumCulled = false;
    p.renderOrder = ORDER.galaxy + 6;
    return p;
  }

  private pleiadesShape: Shape | null = null;
  /** Dust lit by the cluster's own stars, so the haze is hung on their measured places. */
  private pleiades(it: Item): Shape {
    if (this.pleiadesShape) return this.pleiadesShape;
    const c = this.catalog;
    const near: { p: Vec3; m: number }[] = [];
    for (let i = 0; i < 9000 && near.length < 9; i++) {
      const q = sub(scale(starPos(c, i), AU_PER_PC), it.pos);
      if (len(q) < it.R * 1.1) near.push({ p: scale(it.axes.map((a) => dot(a, q)) as unknown as Vec3, 1 / it.R), m: c.absMag[i]! });
    }
    const glow = near.map(({ p, m }) => `h += ${g(Math.min(1.5, 10 ** (-0.4 * (m + 1.5))))} * exp(-length(p - ${vec(p)}) * 6.5);`).join('\n');
    return (this.pleiadesShape = { box: [1.2, 1.2, 1.2], gain: 3.2, dust: 0, glsl: /* glsl */ `
      float h = 0.0; ${glow}
      // Fade out in a ball, well before the walls of the box.
      h *= smoothstep(1.12, 0.45, length(p));
      vec3 w = vec3(vnoise(p * 2.0), vnoise(p * 2.0 + 31.0), vnoise(p * 2.0 + 57.0)) - 0.5;
      // Magnetic fields comb the dust into parallel streaks.
      float n = fbm(vec3(p.x * 2.0 + p.y * 2.0, (p.x - p.y) * 9.0, p.z * 5.0) + w * 3.0, 5);
      col = vec3(0.30, 0.52, 1.0) * h * smoothstep(0.30, 0.70, n) * 1.6; dust = 0.0;` });
  }
}
