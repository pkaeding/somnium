import * as THREE from 'three';
import type { Spot } from '../core/suncycle';
import { kmToAu } from '../core/units';
import type { Frame, Layer } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { aimFullscreen, fullscreen, NOISE, ORDER, toRender } from './util';

const MAX = 90;
/** The Sun close up, one stage unit in radius: its spots, its hot gas, or its inside. */
export class SunFaceLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  spots: Spot[] = [];
  /** Turned so far, radians: carries the grain round with the spots. */
  turn = 0;
  /** 0 ordinary light, 1 extreme ultraviolet. */
  hot = 0;
  cut = false;
  /** 0 quiet to 1 busy. */
  busy = 0;
  private quad: ReturnType<typeof fullscreen> | null = null;
  private build() {
    const q = fullscreen(/* glsl */ `
      varying vec3 vDir; uniform vec3 uC; uniform vec4 uSpot[${MAX}]; uniform int uN; uniform float uTurn, uHot, uCut, uBusy, uT;
      ${NOISE}
      vec3 heat(float x) { return mix(mix(vec3(0.55, 0.10, 0.01), vec3(1.0, 0.45, 0.08), smoothstep(0.0, 0.45, x)), vec3(1.0, 0.93, 0.72), smoothstep(0.4, 1.0, x)); }
      vec3 inner(vec3 p) {
        float r = length(p); vec3 q = normalize(p);
        if (r < 0.25) return mix(vec3(1.0, 0.98, 0.9), vec3(1.0, 0.86, 0.5), smoothstep(0.05, 0.25, r)) * (0.97 + 0.05 * vnoise(p * 60.0 + uT));
        if (r < 0.71) return mix(vec3(1.0, 0.72, 0.28), vec3(0.86, 0.36, 0.07), smoothstep(0.25, 0.71, r)) * (0.93 + 0.12 * vnoise(p * 45.0 + vec3(0.0, uT * 0.4, 0.0)));
        // Rolling cells: hot gas up in the middle, cooler gas down at the sides.
        float a = atan(p.y, length(p.xz)) * 11.0, rise = (r - 0.71) / 0.29;
        float roll = cos(a * 2.0 + 0.8 * sin(rise * 6.28 + uT * 0.8)) * 0.5 + 0.5, n = fbm(q * 9.0 + vec3(0.0, 0.0, r * 14.0 - uT * 0.35), 4);
        return heat(0.12 + 0.5 * roll * (1.0 - 0.4 * rise) + 0.35 * (n - 0.4));
      }
      void main() {
        vec3 d = normalize(vDir), o = -uC; float b = dot(o, d), c = dot(o, o) - 1.0, h = b * b - c;
        float near = length(o + d * max(0.0, -b)); // how close this line of sight passes to the middle
        vec3 limb = normalize(o + d * max(0.0, -b));
        if (h < 0.0) {
          float up = near - 1.0, ray = fbm(vec3(limb * 5.0) + 3.0, 4), glow = 0.0;
          for (int i = 0; i < uN; i++) glow += uSpot[i].w * 22.0 * exp(-(1.0 - dot(limb, uSpot[i].xyz)) * 60.0);
          float g = uHot * exp(-up * 9.0) * (0.25 + 0.6 * ray + min(1.6, glow)) + (1.0 - uHot) * 0.35 * exp(-up * 16.0);
          vec3 col = mix(vec3(1.0, 0.75, 0.4), vec3(0.95, 0.66, 0.18), uHot); gl_FragColor = vec4(col, min(1.0, g)); 
          #include <colorspace_fragment>
          return;
        }
        float s = sqrt(h), t = -b - s; vec3 p = o + d * t;
        if (uCut > 0.5 && p.x > 0.0 && p.z > 0.0) {
          // Through the missing quarter, to whichever wall comes first.
          float ta = d.x < 0.0 ? -o.x / d.x : 1e9, tb = d.z < 0.0 ? -o.z / d.z : 1e9, far = -b + s;
          vec3 pa = o + d * ta, pb = o + d * tb;
          float w = 1e9; if (ta < far && pa.z >= 0.0) w = ta; if (tb < far && pb.x >= 0.0) w = min(w, tb);
          if (w > 1e8) { gl_FragColor = vec4(0.0); return; }
          vec3 q = o + d * w; gl_FragColor = vec4(inner(q) * (w == ta ? 0.88 : 1.0), 1.0);
          #include <colorspace_fragment>
          return;
        }
        float mu = max(0.0, dot(p, -d)), cs = cos(uTurn), sn = sin(uTurn); vec3 g = vec3(cs * p.x - sn * p.z, p.y, sn * p.x + cs * p.z);
        float px = fwidth(dot(p, vec3(1.0))) + 1e-5, fine = smoothstep(0.03, 0.006, px);
        float grain = mix(0.5, vnoise(g * 95.0 + vec3(0.0, uT * 0.5, 0.0)), fine), soft = fbm(g * 7.0, 4);
        float dark = 1.0, faculae = 0.0, plage = 0.0;
        for (int i = 0; i < uN; i++) {
          float r = uSpot[i].w, away = length(p - uSpot[i].xyz); if (away > 0.45) continue;
          float edge = away / r * (0.86 + 0.32 * vnoise(p * 1.4 / r + uSpot[i].xyz * 40.0)), aa = clamp(px / r, 0.03, 0.8);
          dark = min(dark, mix(mix(0.13, 0.62, smoothstep(0.45 - aa * 0.5, 0.5 + aa * 0.5, edge)), 1.0, smoothstep(1.0 - aa, 1.0 + aa, edge)));
          faculae += exp(-pow(away / (r * 2.8 + 0.02), 2.0)); plage += r * 26.0 * exp(-pow(away / (r * 2.2 + 0.05), 2.0));
        }
        vec3 white = vec3(1.0, 0.90, 0.70) * (0.93 + 0.12 * (grain - 0.5) + 0.05 * (soft - 0.5));
        white *= vec3(1.0 - 0.56 * (1.0 - mu), 1.0 - 0.68 * (1.0 - mu), 1.0 - 0.82 * (1.0 - mu)) * dark; // the edge is dimmer and redder
        white += vec3(0.16, 0.13, 0.08) * min(1.0, faculae) * (0.3 + 0.7 * vnoise(g * 40.0)) * smoothstep(0.75, 0.15, mu) * step(0.95, dark);
        float net = fbm(g * 6.0 + 9.0, 5), lace = pow(1.0 - abs(2.0 * vnoise(g * 16.0 + net * 3.0) - 1.0), 4.0);
        float hole = smoothstep(0.62, 0.9, abs(g.y) + 0.25 * (net - 0.5)) * (1.0 - 0.6 * uBusy);
        float gas = (0.10 + 0.34 * net + 0.12 * lace) * (1.0 - 0.75 * hole) + min(1.5, plage) * (0.45 + 0.8 * lace); gas *= 1.0 + 0.9 * pow(1.0 - mu, 3.0);
        vec3 uv = mix(vec3(0.55, 0.28, 0.03), vec3(1.0, 0.86, 0.48), smoothstep(0.2, 1.3, gas)) * gas * 1.5;
        gl_FragColor = vec4(mix(white, uv, uHot), 1.0);
        #include <colorspace_fragment>
      }`, { uC: { value: new THREE.Vector3() }, uSpot: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uN: { value: 0 }, uTurn: { value: 0 }, uHot: { value: 0 }, uCut: { value: 0 }, uBusy: { value: 0 }, uT: { value: 0 } }, { blending: THREE.NormalBlending });
    q.renderOrder = ORDER.bodies - 1; this.object.add(q);
    return q;
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    const q = (this.quad ??= this.build()), u = q.material.uniforms;
    aimFullscreen(q.material, f.camera);
    toRender(STAGE_AT, f.eye, u.uC!.value as THREE.Vector3).multiplyScalar(1 / STAGE_KM);
    const s = [...this.spots].sort((a, b) => b.r - a.r).slice(0, MAX);
    s.forEach((p, i) => (u.uSpot!.value as THREE.Vector4[])[i]!.set(...p.dir, p.r));
    u.uN!.value = s.length; u.uTurn!.value = this.turn; u.uHot!.value = this.hot; u.uCut!.value = this.cut ? 1 : 0; u.uBusy!.value = this.busy; u.uT!.value = f.t;
  }
}
export const SUN_UNIT = kmToAu(STAGE_KM);
