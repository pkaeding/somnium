import * as THREE from 'three';
import { KM_PER_AU } from '../core/units';
import type { Vec3 } from '../core/vec';

/** Render units are km relative to the eye. Subtract in doubles, then hand over to float32. */
export const toRender = (p: Vec3, eye: Vec3, out = new THREE.Vector3()): THREE.Vector3 =>
  out.set((p[0] - eye[0]) * KM_PER_AU, (p[1] - eye[1]) * KM_PER_AU, (p[2] - eye[2]) * KM_PER_AU);

export const v3 = (v: Vec3): THREE.Vector3 => new THREE.Vector3(v[0], v[1], v[2]);

/** Draw order. Sky things ignore depth, so order is all that separates them. */
export const ORDER = { galaxy: 0, stars: 10, skyLines: 20, plane: 30, orbits: 40, bodies: 50, transparent: 60, dots: 70, glow: 75, air: 80, ground: 90 };

/** Shared by catalogue stars, planets-as-dots and the Sun-as-a-star so they are comparable. */
export const STAR_LOOK = /* glsl */ `
// Magnitude to sprite size (px) and opacity. A star at the limit is a faint 1px speck.
vec2 starLook(float mag, float limit, float scale) {
  float x = limit - mag;
  float alpha = smoothstep(-0.4, 3.2, x) * 0.85 + 0.15 * smoothstep(-0.4, 0.2, x);
  float size = 2.1 + 0.5 * pow(max(x, 0.0), 1.42);
  return vec2(min(size, 34.0) * scale, x < -0.4 ? 0.0 : alpha);
}
`;
export const STAR_SPRITE = /* glsl */ `
float starSprite(vec2 pc, float size) {
  float r = length(pc - 0.5) * 2.0;
  if (r > 1.0) discard;
  // Tight core with a soft halo; small stars are nearly all core.
  float halo = exp(-5.0 * r * r) * mix(0.0, 0.35, smoothstep(4.0, 14.0, size));
  float core = exp(-r * r * mix(3.0, 17.0, smoothstep(3.0, 20.0, size)));
  return (core + halo) * smoothstep(1.0, 0.7, r);
}
`;

export function skyMaterial(p: THREE.ShaderMaterialParameters): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, ...p });
}
/** Full-screen triangle; the fragment shader gets vDir, the world direction of each pixel. */
export function fullscreen(fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: THREE.ShaderMaterialParameters = {}): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.Mesh(g, skyMaterial({
    uniforms: { uTanHalf: { value: new THREE.Vector2() }, uCam: { value: new THREE.Matrix3() }, uShift: { value: new THREE.Vector2() }, ...uniforms },
    vertexShader: /* glsl */ `
      uniform vec2 uTanHalf; uniform mat3 uCam; uniform vec2 uShift; varying vec3 vDir; varying vec2 vUv;
      void main() {
        vDir = uCam * vec3((position.xy - uShift) * uTanHalf, -1.0);
        vUv = position.xy * 0.5 + 0.5;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }`,
    fragmentShader, ...extra,
  }));
  m.frustumCulled = false;
  return m;
}
export function aimFullscreen(m: THREE.ShaderMaterial, camera: THREE.PerspectiveCamera): void {
  const h = Math.tan((camera.fov * Math.PI) / 360);
  (m.uniforms.uTanHalf!.value as THREE.Vector2).set(h * camera.aspect, h);
  // A shifted projection keeps the subject centred in the space the panels leave free.
  (m.uniforms.uShift!.value as THREE.Vector2).set(-camera.projectionMatrix.elements[8]!, -camera.projectionMatrix.elements[9]!);
  (m.uniforms.uCam!.value as THREE.Matrix3).setFromMatrix4(camera.matrixWorld);
}

export const NOISE = /* glsl */ `
float hash31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x), mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x), mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int n) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { if (i >= n) break; s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
`;
