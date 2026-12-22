import { localFrame } from '../core/observer';
import { spin } from '../core/ephemeris';
import { kmToAu } from '../core/units';
import { add, dot, scale, sub, type Vec3 } from '../core/vec';
import type { OrbitView } from '../core/view';
import type { Frame } from '../render/frame';
import { orbitView } from './solar';

const R = 6371;
/** Hang over a spot on Earth, `radii` Earth radii from its centre. */
export function above(ms: number, lat: number, lon: number, radii: number): OrbitView {
  const u = localFrame(spin('earth', ms), R, lat, lon).up;
  return orbitView('earth', kmToAu(R * radii), (Math.atan2(-u[2], u[0]) * 180) / Math.PI, (Math.asin(u[1]) * 180) / Math.PI);
}
/** A point on or over the ground, for things that turn with Earth. */
export function ground(f: Frame, lat: number, lon: number, km = 0): { at: Vec3; up: Vec3; seen: boolean } {
  const up = localFrame(f.spin.get('earth')!, R, lat, lon).up;
  const at = add(f.pos.get('earth')!, scale(up, kmToAu(R * 1.002 + km)));
  return { at, up, seen: dot(up, sub(f.eye, at)) > 0 };
}
/** The way across the globe through a few places, bent to follow the ground. */
export function route(f: Frame, places: readonly [number, number][], steps = 16): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 1; i < places.length; i++) for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
    const [a, b] = [places[i - 1]!, places[i]!], q = k / steps;
    out.push(ground(f, a[0] + q * (b[0] - a[0]), a[1] + q * (b[1] - a[1]), 30).at);
  }
  return out;
}
