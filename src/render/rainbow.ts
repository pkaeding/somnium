import type * as THREE from 'three';
import { bow, ring, type Stuff } from '../core/rainbow';
import type { Frame, Layer } from './frame';
import { aimFullscreen, fullscreen, NOISE, ORDER } from './util';
import { Group, Vector3 } from 'three';

const COLORS = [[670, 0.9, 0.05, 0.02], [620, 1, 0.3, 0.02], [585, 0.85, 0.7, 0.05], [545, 0.25, 0.95, 0.1], [500, 0.03, 0.75, 0.5], [465, 0.05, 0.25, 1], [425, 0.35, 0.05, 0.75]] as const;

/** Rain with the Sun behind you, or thin icy cloud with the Sun ahead. */
export class RainbowLayer implements Layer {
  readonly object = new Group();
  mode: 'none' | 'rain' | 'ice' = 'none';
  stuff: Stuff = 'water';
  /** The Sun's height, degrees, and how strong the bow is. */
  sun = 20;
  amount = 1;
  private mesh: ReturnType<typeof fullscreen> | null = null;
  private build() {
    return fullscreen(/* glsl */ `
      varying vec3 vDir; uniform vec3 uSun, uR[7], uC[7]; uniform float uIce, uAmt, uTitan;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir); float off = degrees(acos(clamp(dot(d, uSun) * (uIce > 0.5 ? 1.0 : -1.0), -1.0, 1.0)));
        float hill = 0.12 * fbm(vec3(d.x * 2.2, d.z * 2.2, 2.0), 3) - 0.02, up = d.y;
        vec3 col;
        if (uIce > 0.5) { col = mix(vec3(0.42, 0.52, 0.64), vec3(0.13, 0.25, 0.48), smoothstep(0.0, 0.8, up)); col += 0.09 * (fbm(vec3(d.xz / (up + 0.25) * 2.2, 3.0), 5) - 0.4); }
        else { col = mix(vec3(0.20, 0.225, 0.26), vec3(0.065, 0.08, 0.11), smoothstep(-0.02, 0.6, up)); col *= 0.8 + 0.5 * fbm(vec3(d.xz / (abs(up) + 0.35) * 1.5, 1.0), 5); }
        if (uTitan > 0.5) col = col.ggg * vec3(1.15, 0.72, 0.33);
        vec3 add = vec3(0.0); float blur = 0.22;
        for (int i = 0; i < 7; i++) {
          if (uIce > 0.5) { float x = off - uR[i].z; add += uC[i] * 0.15 * smoothstep(-blur, blur, x) * (exp(-max(x, 0.0) / 0.55) + 0.28 * exp(-max(x, 0.0) / 7.0)); }
          else {
            // Bright at the edge, with a glow inside the first bow and outside the second. Nothing between them.
            float x = uR[i].x - off, y = off - uR[i].y;
            add += uC[i] * smoothstep(-blur, blur, x) * (0.30 * exp(-max(x, 0.0) / 0.32) + 0.020 * exp(-max(x, 0.0) / 16.0));
            add += uC[i] * smoothstep(-blur, blur, y) * (0.11 * exp(-max(y, 0.0) / 0.55) + 0.006 * exp(-max(y, 0.0) / 16.0));
          }
        }
        col += add * uAmt * (uTitan > 0.5 ? vec3(1.0, 0.75, 0.25) : vec3(1.0));
        if (uIce > 0.5) col += vec3(1.0, 0.95, 0.85) * (smoothstep(0.34, 0.26, off) * 3.0 + 0.55 * exp(-off / 2.2) + 0.16 * exp(-off / 11.0));
        if (up < hill) { vec3 g = uTitan > 0.5 ? vec3(0.20, 0.12, 0.05) : vec3(0.07, 0.12, 0.045); col = g * (0.7 + 0.7 * fbm(vec3(d.xz / max(0.02, 0.06 - up) * 2.0, 0.0), 4)) * (uIce > 0.5 ? 0.45 : 1.0) + (uIce > 0.5 ? vec3(0.0) : add * 0.25 * uAmt); }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`, { uSun: { value: new Vector3() }, uR: { value: COLORS.map(() => new Vector3()) }, uC: { value: COLORS.map((c) => new Vector3(c[1], c[2], c[3])) }, uIce: { value: 0 }, uAmt: { value: 1 }, uTitan: { value: 0 } });
  }
  update(f: Frame): void {
    this.object.visible = this.mode !== 'none'; if (this.mode === 'none') return;
    if (!this.mesh) { this.mesh = this.build(); this.mesh.renderOrder = ORDER.bodies - 1; (this.mesh.material as THREE.ShaderMaterial).blending = 0 as THREE.Blending; this.object.add(this.mesh); }
    aimFullscreen(this.mesh.material, f.camera); const u = this.mesh.material.uniforms, h = (this.sun * Math.PI) / 180;
    // You look along -z: the Sun is there with ice about, and behind you with rain.
    (u.uSun!.value as Vector3).set(0, Math.sin(h), Math.cos(h) * (this.mode === 'ice' ? -1 : 1));
    COLORS.forEach((c, i) => (u.uR!.value as Vector3[])[i]!.set(bow(c[0], 1, this.stuff), bow(c[0], 2, this.stuff), ring(c[0])));
    u.uIce!.value = this.mode === 'ice' ? 1 : 0; u.uAmt!.value = this.amount; u.uTitan!.value = this.stuff === 'methane' ? 1 : 0;
  }
}
