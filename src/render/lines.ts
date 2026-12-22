import * as THREE from 'three';
import { KM_PER_AU } from '../core/units';
import { addScaled, cross, dist, norm, perpendicular, scale, type Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER } from './util';

export interface Line {
  /** `sky`: directions, drawn behind everything when standing somewhere. `world`: points in AU, drawn in orbit views. */
  space: 'sky' | 'world';
  /** Give a function for anything that follows a body, so it is never a frame behind. Empty hides the line. */
  pts: readonly Vec3[] | ((f: Frame) => readonly Vec3[]);
  color: string;
  /** Pixels. */
  width?: number;
  alpha?: number;
  /** Fade in from the first point to the last. */
  trail?: boolean;
  /** Number of dashes along the line. */
  dashes?: number;
}

/** n+1 points round a circle; `from`..`to` in radians, measured from `start` if given. */
export function circle(centre: Vec3, normal: Vec3, radius: number, o: { from?: number; to?: number; start?: Vec3; n?: number } = {}): Vec3[] {
  const x = o.start ?? perpendicular(normal);
  const y = cross(normal, x);
  const { from = 0, to = 2 * Math.PI, n = 128 } = o;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return addScaled(addScaled(centre, x, radius * Math.cos(a)), y, radius * Math.sin(a));
  });
}
/** A small circle on the sky. */
export const skyCircle = (pole: Vec3, radiusDeg: number, n = 128): Vec3[] =>
  circle(scale(pole, Math.cos((radiusDeg * Math.PI) / 180)), pole, Math.sin((radiusDeg * Math.PI) / 180), { n });
/** A shaft with a two-stroke head at `b`, drawn without lifting the pen. */
export function arrow(a: Vec3, b: Vec3, normal: Vec3, head: number): Vec3[] {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = cross(normal, d);
  const barb = (s: number) => addScaled(addScaled(b, d, -head), side, s * head * 0.6);
  return [a, b, barb(1), b, barb(-1)];
}

const FAR_KM = 3e14;
interface Slot { line: Line; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; n: number }

/** Lines with real width, which plain GL lines do not have. Scenes add what they need by name. */
export class LineLayer implements Layer {
  readonly object = new THREE.Group();
  private readonly slots = new Map<string, Slot>();

  set(key: string, line: Line): void {
    this.remove(key);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: line.space === 'world', side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(line.color) }, uAlpha: { value: line.alpha ?? 0.8 }, uTrail: { value: line.trail ? 1 : 0 },
        uDashes: { value: line.dashes ?? 0 }, uWidth: { value: line.width ?? 2 }, uPx: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute vec3 other; attribute vec3 corner; uniform vec2 uPx; uniform float uWidth; varying float vS; varying float vT;
        void main() {
          vec3 a = mat3(viewMatrix) * position, b = mat3(viewMatrix) * other;
          // Pull an end that is behind the eye up to just in front of it, or the line would flip over.
          float n = -1e-3 * max(1.0, max(length(a), length(b)) * 1e-3);
          if (a.z > n && b.z > n) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          if (a.z > n) a = mix(a, b, (n - a.z) / (b.z - a.z)); else if (b.z > n) b = mix(b, a, (n - b.z) / (a.z - b.z));
          vec4 p = projectionMatrix * vec4(a, 1.0), q = projectionMatrix * vec4(b, 1.0);
          vec2 d = (q.xy / q.w - p.xy / p.w) * uPx; float l = length(d);
          vec2 side = l > 0.0 ? vec2(-d.y, d.x) / l : vec2(0.0, 1.0);
          // One spare pixel each side for a soft edge.
          p.xy += side * corner.x * (uWidth + 2.0) / uPx * p.w;
          vS = corner.y; vT = corner.x * corner.z; gl_Position = p;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform vec3 uColor; uniform float uAlpha, uTrail, uDashes, uWidth; varying float vS; varying float vT;
        void main() {
          #include <logdepthbuf_fragment>
          if (uDashes > 0.0 && fract(vS * uDashes) > 0.55) discard;
          float edge = clamp((1.0 - abs(vT)) * (uWidth + 2.0) * 0.5, 0.0, 1.0);
          gl_FragColor = vec4(uColor, uAlpha * edge * mix(1.0, 0.12 + 0.88 * vS, uTrail));
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = line.space === 'world' ? ORDER.transparent : ORDER.skyLines;
    this.object.add(mesh);
    this.slots.set(key, { line, mesh, n: -1 });
  }
  remove(key: string): void {
    const s = this.slots.get(key);
    if (!s) return;
    this.object.remove(s.mesh);
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
    this.slots.delete(key);
  }
  clear(): void { for (const k of [...this.slots.keys()]) this.remove(k); }
  get size(): number { return this.slots.size; }

  update(f: Frame): void {
    for (const s of this.slots.values()) {
      const on = (s.line.space === 'world') === (f.view.mode === 'orbit');
      const pts = !on ? [] : typeof s.line.pts === 'function' ? s.line.pts(f) : s.line.pts;
      s.mesh.visible = pts.length > 1;
      if (!s.mesh.visible) continue;
      if (s.n !== pts.length) this.allocate(s, pts.length);
      const pos = s.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const other = s.mesh.geometry.getAttribute('other') as THREE.BufferAttribute;
      const e = s.line.space === 'world' ? f.eye : ([0, 0, 0] as const);
      // Lines past the camera's far limit are shrunk toward the eye, which looks exactly the same.
      const k = s.line.space === 'world' ? Math.min(KM_PER_AU, FAR_KM / Math.max(1, ...pts.map((p) => dist(p, e)))) : 1;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i]!, pts[i + 1]!];
        for (let c = 0; c < 4; c++) {
          const [p, q] = c < 2 ? [a, b] : [b, a];
          pos.setXYZ(i * 4 + c, (p[0] - e[0]) * k, (p[1] - e[1]) * k, (p[2] - e[2]) * k);
          other.setXYZ(i * 4 + c, (q[0] - e[0]) * k, (q[1] - e[1]) * k, (q[2] - e[2]) * k);
        }
      }
      pos.needsUpdate = other.needsUpdate = true;
      const u = s.mesh.material.uniforms;
      (u.uPx!.value as THREE.Vector2).set(f.width, f.height);
    }
  }
  private allocate(s: Slot, n: number): void {
    const g = new THREE.BufferGeometry();
    const m = n - 1;
    for (const name of ['position', 'other']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(m * 12), 3).setUsage(THREE.DynamicDrawUsage));
    const corner = new Float32Array(m * 12);
    const index: number[] = [];
    for (let i = 0; i < m; i++) {
      // Each end sees the segment from its own side, so "left" swaps between them; the last number swaps it back.
      corner.set([1, i / m, 1, -1, i / m, 1, 1, (i + 1) / m, -1, -1, (i + 1) / m, -1], i * 12);
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    }
    g.setAttribute('corner', new THREE.BufferAttribute(corner, 3));
    g.setIndex(index);
    s.mesh.geometry.dispose();
    s.mesh.geometry = g;
    s.n = n;
  }
}
