import * as THREE from 'three';
import { CRITICAL_B, ISCO, orbitRate, schwarzschildAu } from '../core/blackhole';
import { skyFrame } from '../core/deepsky';
import { GAL_AXES_WORLD } from '../core/frames';
import { kelvinToRgb } from '../core/stars';
import { AU_PER_LY, KM_PER_AU } from '../core/units';
import { add, addScaled, cross, dist, len, norm, scale, sub, type Vec3 } from '../core/vec';
import type { TargetRef } from '../core/view';
import { DEEP_SKY, deepPos, deepTarget, type DeepSky } from '../data/deepsky';
import { makeGlare, makeStarBall } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import type { GalaxyLayer } from './galaxy';
import type { Label } from './labels';
import { aimFullscreen, fullscreen, NOISE, ORDER, skyMaterial, v3 } from './util';

/** Lensing fades in between these distances, in Schwarzschild radii. Farther out the hole is under a pixel or two. */
const NEAR = 1500;
const FAR = 3000;
const EFFORT: Record<Quality, { step: number; steps: number; stars: number }> = {
  low: { step: 0.16, steps: 46, stars: 1 },
  medium: { step: 0.1, steps: 80, stars: 2 },
  high: { step: 0.06, steps: 150, stars: 2 },
};
const f5 = (x: number) => x.toFixed(6);

/** Cygnus X-1's blue supergiant: Miller-Jones et al. (2021). */
const COMPANION = { radiusAu: (22.3 * 695700) / KM_PER_AU, separationAu: 0.244, kelvin: 31000, days: 5.599829 };

interface Hole { o: DeepSky; pos: Vec3; rs: number; axis: Vec3; axes: [Vec3, Vec3, Vec3]; target: Extract<TargetRef, { kind: 'point' }>; outer: number }

/**
 * Black holes. For every pixel the path of the light is worked out backward from the
 * eye, by the same steps as core/blackhole.ts, to see where on the disc or sky it began.
 */
export class BlackHoleLayer implements Layer {
  readonly object = new THREE.Group();
  /** True while light bending is on show. For tests. */
  active = false;
  /** The eye is falling freely from far away, not hovering. This holds inside the hole too. */
  falling = false;
  /** Radians the eye is turned away from the hole, to the right. */
  turn = 0;
  private readonly spin = new THREE.Matrix4();
  private readonly holes: Hole[];
  private readonly quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly ball;
  private readonly glare;
  private readonly flow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(private readonly galaxy: GalaxyLayer, quality: Quality) {
    this.holes = DEEP_SKY.filter((o) => o.suns).map((o) => {
      const axes = skyFrame(o.ra, o.dec, o.pa, o.incl, o.ccw);
      // Nobody knows which way Sagittarius A*'s disc leans; this one lies a little off the galaxy's plane.
      const axis = o.id === 'cyg-x1' ? axes[2] : norm(addScaled(GAL_AXES_WORLD[2], GAL_AXES_WORLD[1], 0.12));
      return { o, pos: deepPos.get(o.id)!, rs: schwarzschildAu(o.suns!), axis, axes, target: deepTarget(o), outer: 13 };
    });
    const e = EFFORT[quality];
    this.quad = fullscreen(/* glsl */ `
      precision highp float; varying vec3 vDir;
      uniform vec3 uHole, uAxis, uAxisX, uStarDir, uStarColor; uniform float uD, uTime, uPx, uFade, uOuter, uStarCos, uGain, uFloor, uSpan, uCubeOn, uFall; uniform mat3 uTurn;
      uniform samplerCube uCube;
      ${NOISE}
      vec4 h4(vec3 p) { vec4 q = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
      // Invented stars on a grid over the six faces of a cube. The spots have a fixed size on the
      // real sky, so bending the light stretches them into arcs, as it should.
      vec3 starLayer(vec3 d, float cells, float seed, float power) {
        vec3 a = abs(d); float m = max(a.x, max(a.y, a.z)), face;
        vec2 uv; if (a.x == m) { uv = d.yz / m; face = sign(d.x); } else if (a.y == m) { uv = d.xz / m; face = 3.0 + sign(d.y); } else { uv = d.xy / m; face = 6.0 + sign(d.z); }
        vec2 g = (uv * 0.5 + 0.5) * cells, id = floor(g); vec4 h = h4(vec3(id, face * 7.0 + seed));
        vec2 off = (g - id - (0.2 + 0.6 * h.xy)) / cells * 2.0 / sqrt(1.0 + dot(uv, uv));
        float s = uPx * 0.95, b = pow(h.z, power);
        return mix(vec3(1.0, 0.72, 0.45), vec3(0.7, 0.82, 1.0), h.w * h.w) * b * exp(-dot(off, off) / (s * s * (1.0 + 2.0 * b)));
      }
      vec3 sky(vec3 d) {
        vec3 c = textureCube(uCube, d).rgb * uCubeOn; float lum = dot(c, vec3(0.3, 0.55, 0.15)) + 1e-5;
        c = (1.0 - exp(-c * (lum / (lum + uFloor)) * uGain)) * uSpan * 0.05;
        c += starLayer(d, 46.0, 1.0, 5.0) * 1.3; ${e.stars > 1 ? 'c += starLayer(d, 120.0, 40.0, 7.0) * 0.8;' : ''}
        float k = dot(d, uStarDir);
        if (k > uStarCos) { float mu = sqrt(max(0.0, 1.0 - (1.0 - k) / (1.0 - uStarCos))); c = uStarColor * (0.5 + 0.8 * mu); }
        return c;
      }
      // Glowing gas at p (length r), whose light sets off with angular momentum bz about the axis.
      vec4 disc(vec3 p, float r, float bz, float g) {
        float rate = sqrt(0.5 / (r * r * r));
        float shift = g * sqrt(1.0 - 1.5 / r) / (1.0 - rate * bz);
        // To a faller the gas ahead would be blinding. Hold it down so its pattern still shows.
        if (uFall > 0.5) shift = min(shift, 0.75 + 0.18 * log(1.0 + max(shift, 0.0)));
        vec3 y = cross(uAxis, uAxisX); float a = atan(dot(p, y), dot(p, uAxisX));
        // Inner gas laps outer gas, which would wind any pattern up without end. Fade between two that restart in turn.
        float n = 0.0; const float LIFE = 90.0;
        for (int i = 0; i < 2; i++) {
          float ph = fract(uTime / LIFE + 0.5 * float(i)), q = a - rate * (ph - 0.5) * LIFE, w = 1.0 - abs(2.0 * ph - 1.0);
          vec3 c = vec3(cos(q) * 1.6, sin(q) * 1.6, r * 2.1 + 19.0 * float(i));
          n += w * (0.6 * vnoise(c) + 0.4 * vnoise(c * vec3(2.0, 2.0, 3.1) + 7.0));
        }
        float inner = 1.0 - sqrt(${f5(ISCO)} / r) * 0.97, heat = pow(${f5(ISCO)} / r, 0.75) * pow(max(inner, 0.0), 0.25) * 1.9;
        float t = heat * shift;
        // Hotter is whiter and then bluer; the shift moves it the same way.
        vec3 col = mix(vec3(1.0, 0.24, 0.04), vec3(1.0, 0.66, 0.32), smoothstep(0.35, 0.95, t)); col = mix(col, vec3(0.86, 0.92, 1.0), smoothstep(0.95, 1.8, t));
        float dens = smoothstep(${f5(ISCO)}, ${f5(ISCO + 0.35)}, r) * smoothstep(uOuter, uOuter * 0.55, r) * smoothstep(0.18, 0.78, n + 0.12);
        return vec4(col * 1.5 * t * t * shift * shift * dens, clamp(dens * 0.92, 0.0, 1.0));
      }
      void main() {
        vec3 dir = uTurn * normalize(vDir); float mu = dot(dir, uHole); vec3 side = dir - uHole * mu; float sn = max(length(side), 1e-6);
        vec3 e1 = -uHole, e2 = side / sn;
        float b = max(uD * sn / sqrt(1.0 - 1.0 / uD), 1e-3), u = 1.0 / uD;
        float v = sqrt(max(0.0, 1.0 / (b * b) - u * u + u * u * u)) * (mu > 0.0 ? 1.0 : -1.0);
        float g = 1.0 / sqrt(max(1.0 - 1.0 / uD, 1e-4)); bool lost = false;
        if (uFall > 0.5) {
          // See core/fall.ts. Light that would need to have come from inside the hole is lost.
          float beta = sqrt(u), den = 1.0 - beta * mu, s = max(sn, 1e-3);
          lost = den <= 0.0; g = 1.0 / max(den, 1e-3); b = uD * s * g; v = u * (mu - beta) / s;
        }
        // The path stays in one plane, which cuts the disc's plane along a line, so it can only meet the disc at these angles.
        float cross_ = atan(-dot(uAxis, e1), dot(uAxis, e2)); if (cross_ <= 0.0) cross_ += 3.14159265;
        float bz = -b * dot(cross(e1, e2), uAxis), phi = 0.0, left = lost ? 0.0 : 1.0; vec3 col = vec3(0.0);
        for (int i = 0; i < ${e.steps + 24}; i++) {
          if (lost) break;
          float h = ${f5(e.step)} / max(1.0, u);
          float k1 = u * (1.5 * u - 1.0), x = u + 0.5 * h * v, k2 = x * (1.5 * x - 1.0); x += 0.25 * h * h * k1; float k3 = x * (1.5 * x - 1.0);
          x = u + h * v + 0.5 * h * h * k2; float k4 = x * (1.5 * x - 1.0);
          float un = u + h * v + h * h / 6.0 * (k1 + k2 + k3), vn = v + h / 6.0 * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
          // Between steps the path is a cubic through both ends.
          float c1 = v * h, c2 = 3.0 * (un - u) - 2.0 * c1 - vn * h, c3 = 2.0 * (u - un) + c1 + vn * h;
          if (cross_ < phi + h) {
            float t = (cross_ - phi) / h, uc = u + t * (c1 + t * (c2 + t * c3)); cross_ += 3.14159265;
            if (uc > 1.0 / uOuter && uc < ${f5(1 / ISCO)}) {
              vec4 g = disc((cos(phi + t * h) * e1 + sin(phi + t * h) * e2) / uc, 1.0 / uc, bz, g);
              col += left * g.rgb; left *= 1.0 - g.a;
            }
          }
          if (vn > 0.0 && !(un < 1.0)) break;
          if (un <= 0.0) {
            float t = u / (u - un);
            for (int j = 0; j < 3; j++) t -= (u + t * (c1 + t * (c2 + t * c3))) / (c1 + t * (2.0 * c2 + 3.0 * t * c3));
            phi += h * t;
            vec3 far = sky(cos(phi) * e1 + sin(phi) * e2);
            // Falling, light ahead is bluer and brighter, light behind redder and dimmer. Brightness is held back so that the rest still shows.
            if (uFall > 0.5) far *= mix(vec3(1.25, 0.8, 0.55), vec3(0.75, 0.92, 1.35), smoothstep(0.5, 1.8, g)) * clamp(g, 0.25, 2.2);
            col += left * far; break;
          }
          u = un; v = vn; phi += h;
        }
        gl_FragColor = vec4(1.0 - exp(-col * 1.25), uFade);
        #include <colorspace_fragment>
      }`, {
      uHole: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3() }, uAxisX: { value: new THREE.Vector3() }, uD: { value: 100 }, uTime: { value: 0 }, uPx: { value: 0.001 }, uFade: { value: 0 }, uOuter: { value: 13 },
      uStarDir: { value: new THREE.Vector3(0, 1, 0) }, uStarColor: { value: new THREE.Vector3() }, uStarCos: { value: 2 }, uCube: { value: null }, uCubeOn: { value: 0 }, uGain: { value: 0.4 }, uFloor: { value: 0.5 }, uSpan: { value: 1 }, uFall: { value: 0 }, uTurn: { value: new THREE.Matrix3() },
    }, { blending: THREE.NormalBlending });
    this.quad.renderOrder = ORDER.stars + 5;

    const c = new THREE.Color(...kelvinToRgb(COMPANION.kelvin));
    this.ball = makeStarBall(c.clone().lerp(new THREE.Color('white'), 0.3), quality);
    this.glare = makeGlare(c);
    // Seen from outside the lensing zone: a small bright disc, fed by a stream of gas off the star.
    this.flow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMaterial({
      side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // The star is toward +x at distance 1; the disc reaches 0.2.
      fragmentShader: /* glsl */ `
        varying vec2 vP; uniform float uTime, uFade; ${NOISE}
        void main() {
          float r = length(vP), a = atan(vP.y, vP.x), x = r / 0.2;
          float swirl = fbm(vec3(cos(a + 2.4 * log(r + 0.01) - uTime * 0.25), sin(a + 2.4 * log(r + 0.01) - uTime * 0.25), r * 14.0) * 2.2, 4);
          float d = smoothstep(1.0, 0.55, x) * (0.03 + 0.55 * swirl * swirl) + 0.012 / (x * x * 6.0 + 0.012);
          float bend = 0.13 * sin(3.14159 * clamp((vP.x - 0.12) / 0.55, 0.0, 1.0));
          float s = smoothstep(0.10, 0.2, vP.x) * smoothstep(0.66, 0.5, vP.x), w = mix(0.018, 0.06, clamp((vP.x - 0.1) / 0.5, 0.0, 1.0));
          float stream = s * exp(-(vP.y - bend) * (vP.y - bend) / (w * w)) * (0.25 + 0.7 * fbm(vec3(vP.x * 9.0 + uTime * 0.3, vP.y * 26.0, 3.0), 4));
          vec3 c = mix(vec3(1.0, 0.45, 0.2), vec3(0.85, 0.92, 1.0), smoothstep(0.9, 0.1, x)) * min(d, 1.4) + vec3(0.6, 0.75, 1.0) * stream * 0.55;
          gl_FragColor = vec4(c * uFade, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.flow.frustumCulled = false;
    this.flow.matrixAutoUpdate = false;
    this.flow.renderOrder = ORDER.transparent;
    this.object.add(this.quad, this.ball, this.glare, this.flow);
  }

  /** From the eye to the hole, AU. Taken from the view when we are orbiting it: a galaxy away, doubles are only good to a few km. */
  private rel(h: Hole, f: Frame): Vec3 {
    const v = f.view;
    const raw = sub(h.pos, f.eye);
    if (v.mode === 'orbit' && v.target.kind === 'point' && v.target.pos === h.pos && Math.abs(len(raw) / v.dist - 1) < 0.02) return scale(f.pose.forward, v.dist);
    return raw;
  }

  update(f: Frame): void {
    let near: Hole | null = null;
    if (f.options.deepSky) for (const h of this.holes) if (dist(h.pos, f.eye) < AU_PER_LY) near = h;
    this.object.visible = near !== null;
    this.active = false;
    if (!near) return;
    const rel = this.rel(near, f);
    const D = len(rel) / near.rs;
    const fade = 1 - THREE.MathUtils.smoothstep(D, NEAR, FAR);
    this.active = this.quad.visible = fade > 0;
    const u = this.quad.material.uniforms;
    const binary = near.o.id === 'cyg-x1';
    let star: Vec3 | null = null;
    let out: Vec3 = near.axes[0];
    if (binary) {
      const a = ((f.ms / 86400000 / COMPANION.days) % 1) * 2 * Math.PI;
      out = add(scale(near.axes[0], Math.cos(a)), scale(near.axes[1], Math.sin(a)));
      star = addScaled(rel, out, COMPANION.separationAu);
    }
    if (this.active) {
      aimFullscreen(this.quad.material, f.camera);
      (u.uHole!.value as THREE.Vector3).copy(v3(norm(rel)));
      (u.uAxis!.value as THREE.Vector3).copy(v3(near.axis));
      (u.uAxisX!.value as THREE.Vector3).copy(v3(norm(cross(near.axis, [0.3, 0.8, 0.52]))));
      u.uD!.value = this.falling ? D : Math.max(D, 1.6);
      u.uFall!.value = this.falling ? 1 : 0;
      (u.uTurn!.value as THREE.Matrix3).setFromMatrix4(this.spin.makeRotationAxis(v3(f.pose.up), -this.turn));
      // The gas's own clock, sped up so that the inner edge goes round in about eight seconds.
      u.uTime!.value = (f.t * 2 * Math.PI) / (8 * orbitRate(ISCO));
      u.uPx!.value = Math.min(f.radPerPx / f.pixelRatio, this.falling ? 0.0016 : 1);
      u.uFade!.value = fade;
      u.uOuter!.value = near.outer;
      const s = this.galaxy.sky;
      u.uCube!.value = s.texture;
      u.uCubeOn!.value = s.ready ? 1 : 0;
      u.uGain!.value = s.gain;
      u.uFloor!.value = s.floor;
      u.uSpan!.value = s.span;
      u.uStarCos!.value = 2;
      if (star) {
        (u.uStarDir!.value as THREE.Vector3).copy(v3(norm(star)));
        u.uStarCos!.value = Math.sqrt(1 - (COMPANION.radiusAu / len(star)) ** 2);
        (u.uStarColor!.value as THREE.Vector3).set(...kelvinToRgb(COMPANION.kelvin)).multiplyScalar(1.6);
      }
    }
    // The lensing pass draws the star itself, bent; drawing it here too would cover the shadow.
    this.ball.visible = this.glare.visible = this.flow.visible = star !== null && fade < 1;
    if (star && fade < 1) {
      const p = v3(star).multiplyScalar(KM_PER_AU);
      const r = COMPANION.radiusAu * KM_PER_AU;
      this.ball.matrix.makeScale(r, r, r).setPosition(p);
      this.ball.matrixWorldNeedsUpdate = true;
      this.ball.material.uniforms.uTime!.value = f.t;
      const px = Math.asin(Math.min(1, r / p.length())) / f.radPerPx;
      const want = Math.max(px * 2.6, 40);
      this.glare.position.copy(p);
      this.glare.quaternion.copy(f.camera.quaternion);
      this.glare.scale.setScalar(want * f.radPerPx * p.length());
      this.glare.material.uniforms.uDisc!.value = Math.max(0.03, px / want);
      const k = COMPANION.separationAu * KM_PER_AU;
      this.flow.matrix.makeBasis(v3(out), v3(cross(near.axis, out)), v3(near.axis)).scale(new THREE.Vector3(k, k, k)).setPosition(v3(rel).multiplyScalar(KM_PER_AU));
      this.flow.matrixWorldNeedsUpdate = true;
      this.flow.material.uniforms.uTime!.value = f.t;
      this.flow.material.uniforms.uFade!.value = (1 - fade) * THREE.MathUtils.smoothstep(D * near.rs, 0.002, 0.02);
    }
  }

  labels(f: Frame, pick: (t: TargetRef) => void): Label[] {
    if (!f.options.deepSky) return [];
    const out: Label[] = [];
    for (const h of this.holes) {
      const d = dist(h.pos, f.eye);
      const goal = f.view.mode === 'orbit' && f.view.target.kind === 'point' && f.view.target.name === h.o.name;
      if (!goal && !(f.options.starNames && d < 9000 * AU_PER_LY && d > AU_PER_LY && f.sunDist > 3000)) continue;
      const px = Math.asin(Math.min(1, (CRITICAL_B * h.rs) / d)) / f.radPerPx;
      if (px > 70) continue;
      out.push({ key: `d-${h.o.id}`, text: h.o.name, dir: this.rel(h, f), kind: 'deep', priority: goal ? 97 : 60, offset: 10 + px * 1.5, onPick: () => pick(h.target) });
    }
    return out;
  }
}
