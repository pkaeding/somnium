/** Uranus, which rolls round the Sun on its side. Pure: no drawing. Years, degrees, Earth weights. */
import type { Vec3 } from './vec';
export const LAP = 84.02, TILT = 97.77, DAY_H = 17.25, SOLSTICE = 1986.05;
const R = Math.PI / 180;
/** The end of the axis that turns against the clock. It is the south pole by the astronomers' rule. */
export const POLE: Vec3 = [Math.sin(TILT * R), Math.cos(TILT * R), 0];
/** Way from the Sun to Uranus. In 1986 the south pole pointed almost straight at the Sun. */
export const place = (year: number): Vec3 => { const a = (2 * Math.PI * (year - SOLSTICE)) / LAP; return [-Math.cos(a), 0, Math.sin(a)]; };
/** Latitude with the Sun overhead, north positive. */
export const overhead = (year: number): number => { const p = place(year); return Math.asin(p[0] * POLE[0] + p[1] * POLE[1] + p[2] * POLE[2]) / R; };
/** Share of a spin with the Sun up, 0 to 1. */
export const sunUp = (lat: number, year: number): number => { const c = -Math.tan(lat * R) * Math.tan(overhead(year) * R); return c <= -1 ? 1 : c >= 1 ? 0 : Math.acos(c) / Math.PI; };
/** Years the Sun stays up without setting, once a lap. */
export const longDay = (lat: number): number => { let n = 0; for (let i = 0; i < 4000; i++) if (sunUp(lat, SOLSTICE + (LAP * i) / 4000) === 1) n++; return (n / 4000) * LAP; };
/** The spin before the knock, against today's, and the way the blow leans. Both are assumed. */
const BEFORE = 0.7, LEAN = 130;
/** A blow from something `weight` Earths, falling in at 21 km/s, `off` of the way from the middle to the edge. */
export function knock(weight: number, off: number): { tilt: number; hours: number; spin: Vec3 } {
  const x = (weight * 5.972e24 * 21000 * off * 2.5362e7) / (0.23 * 8.68e25 * 2.5362e7 ** 2 * ((2 * Math.PI) / (DAY_H * 3600)));
  const y = BEFORE + x * Math.cos(LEAN * R), z = x * Math.sin(LEAN * R), l = Math.hypot(y, z);
  return { tilt: Math.atan2(z, y) / R, hours: DAY_H / l, spin: [0, y / l, z / l] };
}
