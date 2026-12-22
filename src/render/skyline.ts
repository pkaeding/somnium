import * as THREE from 'three';
import { rng } from '../core/galaxy';
import { DEG } from '../core/units';
import { addScaled, scale } from '../core/vec';
import type { Frame, Layer } from './frame';
import { ORDER } from './util';

type P = readonly [x: number, y: number, z: number];
type C = readonly [number, number, number];
/** Metres from the eye to the ground. */
const EYE = 2;
/** How far off the house stands before you step back. */
export const HOUSE_M = 40;

/** Flat-coloured shapes in metres: x right, y up from the ground, z along the road. */
class Shapes {
  pos: number[] = [];
  col: number[] = [];
  /** Light of its own; and whether it moves away as you step back. */
  extra: number[] = [];
  poly(pts: P[], c: C, glow = 0, fixed = false): void {
    for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) {
      this.pos.push(p[0], p[1] - EYE, p[2]);
      this.col.push(...c);
      this.extra.push(glow, fixed ? 0 : 1);
    }
  }
  rect(x0: number, y0: number, x1: number, y1: number, z: number, c: C, glow = 0): void {
    this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, glow);
  }
  blob(x: number, y: number, z: number, rx: number, ry: number, c: C, wobble = 0, seed = 0): void {
    this.poly(Array.from({ length: 28 }, (_, i): P => {
      const a = (i / 28) * 2 * Math.PI;
      const k = 1 + wobble * Math.sin(a * 5 + seed) * Math.sin(a * 3 + seed * 2.7);
      return [x + rx * k * Math.cos(a), y + ry * k * Math.sin(a), z];
    }), c);
  }
}

function house(s: Shapes, x: number, z: number, w: number, h: number, wall: C, roof: C): void {
  const [l, r, top, deep] = [x - w / 2, x + w / 2, h + w * 0.42, w * 1.3];
  const dim = (c: C, k: number): C => [c[0] * k, c[1] * k, c[2] * k];
  // The side facing the road, then the front.
  const e = x > 0 ? l : r;
  const eave = x > 0 ? e - 0.4 : e + 0.4;
  s.poly([[e, 0, z], [e, 0, z + deep], [e, h, z + deep], [e, h, z]], dim(wall, 0.7));
  s.poly([[eave, h - 0.2, z - 0.4], [eave, h - 0.2, z + deep], [x, top, z + deep], [x, top, z - 0.4]], dim(roof, 0.8));
  s.rect(x + w * 0.18, h, x + w * 0.18 + 0.8, top + 0.7, z, dim(roof, 1.1));
  s.poly([[l, 0, z], [r, 0, z], [r, h, z], [x, top, z], [l, h, z]], wall);
  for (const [a, b] of [[l - 0.4, h - 0.25], [r + 0.4, h - 0.25]] as const) s.poly([[a, b, z], [x, top, z], [x, top + 0.35, z], [a, b + 0.35, z]], roof);
  const lit: C = [1, 0.62, 0.24];
  const win = (cx: number, cy: number, on: boolean) => {
    s.rect(cx - 0.55, cy - 0.65, cx + 0.55, cy + 0.65, z, on ? lit : [0.03, 0.035, 0.05], on ? 0.75 : 0);
    s.rect(cx - 0.05, cy - 0.65, cx + 0.05, cy + 0.65, z, dim(wall, 0.5));
  };
  win(x - w * 0.3, 1.7, true); win(x + w * 0.3, 1.7, true); win(x, h + 0.5, z < 100);
  s.rect(x - 0.5, 0, x + 0.5, 2.1, z, dim(roof, 0.7));
}
function tree(s: Shapes, x: number, z: number, h: number, seed: number): void {
  const k = 0.75 + 0.35 * (seed % 1);
  const leaf: C = [0.045 * k, 0.075 * k, 0.05 * k];
  if (seed % 1 < 0.45) {
    s.rect(x - h * 0.02, 0, x + h * 0.02, h * 0.3, z, [0.05, 0.04, 0.035]);
    for (let i = 0; i < 4; i++) { const b = h * (0.12 + 0.2 * i); const w = h * (0.2 - 0.04 * i); s.poly([[x - w, b, z], [x + w, b, z], [x, b + h * 0.36, z]], leaf); }
  } else {
    s.rect(x - h * 0.03, 0, x + h * 0.03, h * 0.5, z, [0.05, 0.04, 0.035]);
    s.blob(x - h * 0.13, h * 0.55, z, h * 0.24, h * 0.24, leaf, 0.14, seed);
    s.blob(x + h * 0.14, h * 0.6, z, h * 0.23, h * 0.23, leaf, 0.14, seed + 2);
    s.blob(x, h * 0.76, z, h * 0.24, h * 0.24, leaf, 0.14, seed + 4);
  }
}
/** Someone out for a walk: something everybody knows the size of. */
function person(s: Shapes, x: number, z: number): void {
  const c: C = [0.05, 0.05, 0.07];
  s.poly([[x - 0.19, 0, z], [x - 0.03, 0, z], [x + 0.02, 0.9, z], [x - 0.17, 0.9, z]], c);
  s.poly([[x + 0.05, 0, z], [x + 0.21, 0, z], [x + 0.17, 0.9, z], [x - 0.02, 0.9, z]], c);
  s.poly([[x - 0.2, 0.75, z], [x + 0.2, 0.75, z], [x + 0.25, 1.42, z], [x + 0.12, 1.52, z], [x - 0.12, 1.52, z], [x - 0.25, 1.42, z]], c);
  s.blob(x, 1.66, z, 0.12, 0.15, c);
}

/** A road with houses, trees and a walker, to compare the Moon with. */
export class SkylineLayer implements Layer {
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  visible = false;
  /** Compass direction of the road, degrees. */
  az = 90;
  /** Metres stepped back from the usual spot. */
  back = 0;
  constructor() {
    const s = new Shapes();
    s.poly([[-2.4, 0, 3], [2.4, 0, 3], [2.4, 0, 5000], [-2.4, 0, 5000]], [0.13, 0.125, 0.12], 0, true);
    const items: { z: number; draw(): void }[] = [
      { z: HOUSE_M, draw: () => house(s, 9.5, HOUSE_M, 8, 4.6, [0.32, 0.27, 0.22], [0.17, 0.07, 0.05]) },
      { z: 95, draw: () => house(s, -15, 95, 9, 5, [0.26, 0.27, 0.27], [0.08, 0.08, 0.1]) },
      { z: 170, draw: () => house(s, 19, 170, 9, 6, [0.3, 0.24, 0.19], [0.14, 0.07, 0.05]) },
      { z: 300, draw: () => house(s, -21, 300, 10, 6, [0.28, 0.26, 0.23], [0.1, 0.07, 0.06]) },
      { z: HOUSE_M - 1, draw: () => person(s, -1.4, HOUSE_M - 1) },
    ];
    const rand = rng(41);
    for (let i = 0; i < 90; i++) {
      const z = 34 * 22 ** rand();
      const side = rand() < 0.5 ? -1 : 1;
      // Leave the road open, so there is always a gap for the Moon.
      const x = side * (13 + z * 0.045 + rand() * z * 0.75);
      const h = 5 + 7 * rand();
      const seed = rand() * 50;
      items.push({ z, draw: () => tree(s, x, z, h, seed) });
    }
    // Far things first: nothing here uses the depth buffer.
    for (const it of items.sort((a, b) => b.z - a.z)) it.draw();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
    g.setAttribute('extra', new THREE.Float32BufferAttribute(s.extra, 2));
    const v = () => ({ value: new THREE.Vector3() });
    this.object = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uX: v(), uUp: v(), uZ: v(), uBack: { value: 0 }, uLight: { value: 1 }, uNight: { value: 1 }, uAlpha: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 color; attribute vec2 extra; uniform vec3 uX, uUp, uZ; uniform float uBack, uLight, uNight; varying vec3 vC;
        void main() {
          vec3 p = position; p.z += uBack * extra.y;
          vC = color * mix(uLight, uNight, extra.x);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (uX * p.x + uUp * p.y + uZ * p.z), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; uniform float uAlpha;
        void main() { gl_FragColor = vec4(vC, uAlpha);
        #include <colorspace_fragment>
        }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.ground + 5;
  }
  update(f: Frame): void {
    this.object.visible = this.visible && f.site !== null && f.options.ground;
    if (!f.site || !this.object.visible) return;
    const { up, north, east } = f.site.state;
    const [c, s] = [Math.cos(this.az * DEG), Math.sin(this.az * DEG)];
    const u = this.object.material.uniforms;
    (u.uUp!.value as THREE.Vector3).set(...up);
    (u.uZ!.value as THREE.Vector3).set(...addScaled(scale(north, c), east, s));
    (u.uX!.value as THREE.Vector3).set(...addScaled(scale(east, c), north, -s));
    u.uBack!.value = this.back;
    u.uLight!.value = 0.12 + 1.5 * THREE.MathUtils.smoothstep(f.site.sunAlt, -9, 25);
    u.uNight!.value = 1 - 0.8 * THREE.MathUtils.smoothstep(f.site.sunAlt, -3, 8);
    u.uAlpha!.value = f.arrival;
  }
}
