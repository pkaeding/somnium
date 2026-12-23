/** Three moons in step, and what that does to the first of them. Pure: no drawing. */
import type { Vec3 } from './vec';

/** Thousands of km from Jupiter, and days to go round. */
export const TRIO = [{ id: 'io', name: 'Io', far: 421.8, days: 1.769138, color: '#f0c15a' }, { id: 'europa', name: 'Europa', far: 671.1, days: 3.551181, color: '#8fc7ff' }, { id: 'ganymede', name: 'Ganymede', far: 1070.4, days: 7.154553, color: '#ff9e61' }] as const;
/** How far Io's path is from round. */
export const OVAL = 0.0041;
/** Degrees round Jupiter at `laps` laps of Io. Io and Europa meet at 0, always, and Ganymede is then never there too. */
export const around = (i: number, laps: number): number => 360 * (laps / 2 ** i) + (i === 2 ? 90 : 0);
/** Place on the drawing plane, lengths in thousands of km, with Io's path as oval as `e`. */
export function moonAt(i: number, laps: number, e: number): Vec3 {
  const M = (around(i, laps) * Math.PI) / 180; if (i > 0) return [TRIO[i]!.far * Math.cos(M), 0, -TRIO[i]!.far * Math.sin(M)];
  let E = M; for (let k = 0; k < 20; k++) E = M + e * Math.sin(E);
  return [TRIO[0].far * (Math.cos(E) - e), 0, -TRIO[0].far * Math.sqrt(1 - e * e) * Math.sin(E)];
}
export const farNow = (p: Vec3): number => Math.hypot(p[0], p[2]);
/** Jupiter's stretching of Io, against its average. It falls with the cube of distance. */
export const stretch = (laps: number, e: number): number => (TRIO[0].far / farNow(moonAt(0, laps, e))) ** 3;
/** Heat from the squeezing, against today's. It goes with the square of how oval the path is. */
export const heat = (e: number): number => (e / OVAL) ** 2;
/** How near Io and Europa are to lining up, degrees apart as seen from Jupiter. */
export const gap = (laps: number): number => { const d = (((around(0, laps) - around(1, laps)) % 360) + 360) % 360; return Math.min(d, 360 - d); };
