import type * as THREE from 'three';
import { Group, Vector2 } from 'three';
import type { Frame, Layer } from './frame';
import { aimFullscreen, fullscreen, ORDER } from './util';

/** Far-off galaxies seen past a heavy one. You look along -z; one unit of the picture is a second of arc. */
export class LensLayer implements Layer {
  readonly object = new Group();
  visible = false;
  /** Radius of the ring; where the thing behind really is; how squashed the lens is; a point of light instead of a galaxy. */
  radius = 2.3;
  at: [number, number] = [0, 0];
  flat = 0;
  point = false;
  /** Seconds of arc for one unit of tangent. */
  scale = 24;
  private mesh: ReturnType<typeof fullscreen> | null = null;
  private build() {
    return fullscreen(/* glsl */ `
      varying vec3 vDir; uniform float uR, uFlat, uPoint, uScale; uniform vec2 uAt;
      float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      vec3 disc(vec2 p, float size, float tilt, float turn, vec3 tint) { float c = cos(turn), s = sin(turn); p = vec2(c * p.x + s * p.y, (c * p.y - s * p.x) / tilt) / size; return tint * exp(-2.2 * length(p)); }
      vec3 far(vec2 b) {
        vec3 c = vec3(0.0);
        for (int k = 0; k < 2; k++) { float cell = k == 0 ? 2.6 : 1.3; vec2 g = floor(b / cell);
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 q = g + vec2(float(i), float(j)) + float(k) * 57.0; float r = h1(q); if (r < 0.55) continue;
            vec2 o = (q - float(k) * 57.0 + 0.5 + 0.6 * (vec2(h1(q + 3.1), h1(q + 7.7)) - 0.5)) * cell; float t = h1(q + 11.0);
            c += disc(b - o, cell * (0.05 + 0.07 * h1(q + 5.0)), 0.3 + 0.7 * h1(q + 9.0), t * 6.3, mix(vec3(0.9, 0.5, 0.28), vec3(0.4, 0.55, 0.9), t) * 0.32); } }
        return c;
      }
      vec3 source(vec2 p) {
        if (uPoint > 0.5) return vec3(0.75, 0.88, 1.0) * 2.4 * exp(-dot(p, p) / 0.0045);
        float r = length(p), a = atan(p.y, p.x); float arms = 0.55 + 0.45 * cos(2.0 * a - 7.0 * log(r + 0.05));
        return vec3(0.30, 0.55, 1.0) * 1.7 * exp(-r / 0.24) * arms + vec3(1.0, 0.85, 0.6) * 1.2 * exp(-r * r / 0.004);
      }
      void main() {
        vec3 d = normalize(vDir); if (d.z > -0.1) { gl_FragColor = vec4(0.004, 0.005, 0.01, 1.0); return; }
        vec2 t = d.xy / -d.z * uScale; float r = max(length(t), 1e-4);
        vec2 b = t - uR * t / r + uFlat * uR * vec2(t.x, -t.y);
        vec3 c = vec3(0.004, 0.005, 0.01) + far(b) + source(b - uAt);
        c += vec3(1.0, 0.72, 0.42) * smoothstep(0.0, 0.3, uR) * (1.1 * exp(-r / (0.10 + 0.05 * uR)) + 0.10 * exp(-r / (0.35 + 0.2 * uR)));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`, { uR: { value: 0 }, uFlat: { value: 0 }, uPoint: { value: 0 }, uScale: { value: 1 }, uAt: { value: new Vector2() } });
  }
  update(f: Frame): void {
    this.object.visible = this.visible; if (!this.visible) return;
    if (!this.mesh) { this.mesh = this.build(); this.mesh.renderOrder = ORDER.bodies - 1; (this.mesh.material as THREE.ShaderMaterial).blending = 0 as THREE.Blending; this.object.add(this.mesh); }
    aimFullscreen(this.mesh.material, f.camera); const u = this.mesh.material.uniforms;
    u.uR!.value = this.radius; u.uFlat!.value = this.flat; u.uPoint!.value = this.point ? 1 : 0; u.uScale!.value = this.scale; (u.uAt!.value as Vector2).set(...this.at);
  }
}
