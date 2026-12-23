import * as THREE from 'three';
import type { Frame, Layer, Quality } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { aimFullscreen, fullscreen, NOISE, ORDER, toRender } from './util';

/** The air: seen from inside at any height by day, or cut through and seen from the side. */
export class AirViewLayer implements Layer {
  readonly object = new THREE.Group();
  mode: 'none' | 'climb' | 'side' = 'none';
  /** Height of the eye above the ground, km, when climbing. */
  km = 0;
  /** Top of the picture, km, from the side. */
  top = 60;
  private climb: ReturnType<typeof fullscreen> | null = null;
  private side: ReturnType<typeof fullscreen> | null = null;
  constructor(private readonly quality: Quality) {}
  private buildClimb() {
    const steps = { low: 14, medium: 24, high: 36 }[this.quality];
    return fullscreen(/* glsl */ `
      varying vec3 vDir; uniform float uKm; uniform vec3 uSun;
      const float R = 6371.0; const vec3 RAY = vec3(5.8e-3, 13.5e-3, 33.1e-3); const float MIE = 4.0e-3;
      ${NOISE}
      // Distances along a line to a ball of radius q round the Earth's middle. Written so that small heights keep their digits.
      vec2 ball(float h, float dy, float q) { float b = (R + h) * dy, c = (h - q) * (2.0 * R + h + q), D = b * b - c; if (D < 0.0) return vec2(1.0, -1.0); float s = sqrt(D); return b > 0.0 ? vec2(-b - s, c / (-b - s)) : vec2(c / (-b + s), -b + s); }
      vec3 land(vec3 n, float far) {
        float h = fbm(n * 26.0 + 4.0, 6), f = smoothstep(500.0, 5.0, far);
        vec3 sea = vec3(0.012, 0.045, 0.10), dry = mix(vec3(0.07, 0.10, 0.04), vec3(0.23, 0.18, 0.11), smoothstep(0.3, 0.7, fbm(n * 160.0, 4)));
        vec3 c = mix(sea, dry * (1.0 - f * 0.25 * vnoise(n * 6371.0 * 0.8)), smoothstep(0.455, 0.465, h));
        float cloud = smoothstep(0.58, 0.80, fbm(n * 90.0 + vec3(0.0, 9.0, 0.0), 6) * 0.75 + 0.3 * fbm(n * 14.0, 3)) * smoothstep(1.5, 5.0, uKm);
        return mix(c, vec3(0.62), cloud * 0.9);
      }
      void main() {
        vec3 d = normalize(vDir); vec2 e = ball(uKm, d.y, 0.0), a = ball(uKm, d.y, 100.0);
        bool ground = e.y > 0.0 && e.x > 0.0 && d.y < 0.0; float t0 = max(0.0, a.x), t1 = a.y;
        vec3 col = vec3(0.0), through = vec3(1.0);
        if (a.y > 0.0) {
          if (ground) t1 = e.x;
          float mu = dot(d, uSun), pr = 0.0597 * (1.0 + mu * mu), g = 0.76, pm = 0.0796 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
          vec2 depth = vec2(0.0); float last = t0;
          for (int i = 0; i < ${steps}; i++) {
            float u = (float(i) + 1.0) / ${steps}.0, t = t0 + (t1 - t0) * u * u, m = 0.5 * (t + last), ds = t - last; last = t;
            float h = sqrt(max(0.0, (R + uKm) * (R + uKm) + m * m + 2.0 * (R + uKm) * m * d.y)) - R; h = max(h, 0.0);
            vec2 rho = vec2(exp(-h / 8.0), exp(-h / 1.4)) * ds; depth += rho * 0.5;
            vec2 light = vec2(8.0 * exp(-h / 8.0), 1.4 * exp(-h / 1.4)) / uSun.y;
            vec3 dim = exp(-RAY * (depth.x + light.x) - MIE * (depth.y + light.y)); depth += rho * 0.5;
            col += dim * (RAY * rho.x * pr + MIE * rho.y * pm); 
            col += dim * RAY * rho.x * 0.03; // light that has bounced more than once
          }
          through = exp(-RAY * depth.x - MIE * depth.y); col *= 13.0;
        }
        if (ground) { vec3 n = vec3(0.0, 1.0, 0.0) * (1.0 + uKm / R) + d * (e.x / R); col += through * land(normalize(n), e.x) * uSun.y * 1.9; }
        else { float s = dot(d, uSun); col += through * (smoothstep(0.99996, 0.99998, s) * 30.0 + 0.5 * pow(max(s, 0.0), 2500.0) + 0.12 * pow(max(s, 0.0), 200.0)); }
        gl_FragColor = vec4(1.0 - exp(-col * 1.25), 1.0);
        #include <colorspace_fragment>
      }`, { uKm: { value: 0 }, uSun: { value: new THREE.Vector3(0.45, 0.62, 0.64).normalize() } }, { blending: THREE.NoBlending });
  }
  private buildSide() {
    return fullscreen(/* glsl */ `
      varying vec3 vDir; uniform vec3 uC; uniform float uTop, uT;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir); if (abs(d.z) < 1e-5) discard; float t = uC.z / d.z; if (t < 0.0) discard;
        vec2 q = d.xy * t - uC.xy; float km = (length(q) - 1.0) * 6371.0, x = atan(q.x, q.y) * 6371.0;
        // One big mountain and some lesser ones.
        float hill = 8.85 * exp(-pow(abs(x + uTop * 0.17) / 7.0, 1.3)) * (0.9 + 0.2 * vnoise(vec3(x * 0.9, 0.0, 1.0))) + 2.2 * fbm(vec3(x * 0.12, 3.0, 0.0), 4) * smoothstep(0.0, 15.0, abs(x + uTop * 0.17)) ;
        float px = fwidth(km);
        // As bright as the air is thick, with a little help high up so that the thin part shows at all.
        float thick = exp(-km / 8.0); vec3 c = vec3(0.10, 0.30, 0.72) * (thick * 1.1 + 0.16 * exp(-km / 24.0)) + vec3(0.25, 0.28, 0.30) * exp(-km / 2.5);
        float ozone = exp(-pow((km - 24.0) / 7.0, 2.0)); c += vec3(0.06, 0.02, 0.12) * ozone;
        float ice = exp(-pow((km - 82.0) / max(0.7, px), 2.0)) * smoothstep(0.35, 0.7, vnoise(vec3(x * 0.03, 0.0, 5.0))); c += vec3(0.35, 0.55, 0.7) * ice * step(60.0, uTop);
        float fold = pow(vnoise(vec3(x * 0.09 + 0.6 * sin(uT * 0.2), uT * 0.12, 2.0)), 2.0) * smoothstep(uTop * 0.02, uTop * 0.2, x);
        c += fold * (vec3(0.12, 0.75, 0.32) * smoothstep(97.0, 112.0, km) * exp(-max(0.0, km - 112.0) / 45.0) + vec3(0.62, 0.07, 0.12) * smoothstep(150.0, 230.0, km) * exp(-max(0.0, km - 230.0) / 70.0));
        c *= smoothstep(uTop * 1.5, uTop * 1.0, km);
        vec3 rock = mix(vec3(0.16, 0.13, 0.10), vec3(0.85), smoothstep(5.0, 6.5, km)) * (0.8 + 0.4 * vnoise(vec3(x * 1.5, km * 1.5, 0.0)));
        if (km < -uTop * 0.012) rock *= max(0.25, exp((km + uTop * 0.012) / (uTop * 0.1)));
        c = mix(rock, c, smoothstep(hill - px, hill + px, km));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`, { uC: { value: new THREE.Vector3() }, uTop: { value: 60 }, uT: { value: 0 } }, { blending: THREE.NoBlending });
  }
  update(f: Frame): void {
    this.object.visible = this.mode !== 'none';
    if (this.climb) this.climb.visible = this.mode === 'climb';
    if (this.side) this.side.visible = this.mode === 'side';
    if (this.mode === 'none') return;
    if (this.mode === 'climb') {
      if (!this.climb) { this.climb = this.buildClimb(); this.climb.renderOrder = ORDER.bodies - 1; this.object.add(this.climb); }
      aimFullscreen(this.climb.material, f.camera); this.climb.material.uniforms.uKm!.value = Math.max(0.003, this.km);
    } else {
      if (!this.side) { this.side = this.buildSide(); this.side.renderOrder = ORDER.bodies - 1; this.object.add(this.side); }
      aimFullscreen(this.side.material, f.camera); const u = this.side.material.uniforms;
      toRender(STAGE_AT, f.eye, u.uC!.value as THREE.Vector3).multiplyScalar(1 / STAGE_KM); u.uTop!.value = this.top; u.uT!.value = f.t;
    }
  }
}
