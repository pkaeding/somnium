/** The stars that circle the black hole in the middle of our Galaxy. Pure: no drawing. Angles in degrees, sizes in arcseconds on the sky. */
import type { Vec3 } from './vec';
export interface Circler { id: string; a: number; e: number; i: number; node: number; peri: number; at: number; years: number }
const s = (id: string, a: number, e: number, i: number, node: number, peri: number, at: number, years: number): Circler => ({ id, a, e, i, node, peri, at, years });
export const CIRCLERS: readonly Circler[] = [
  s('S2', 0.1251, 0.8843, 133.91, 228.07, 66.25, 2018.379, 16.0518), s('S38', 0.1416, 0.8201, 171.1, 101.06, 17.99, 2003.19, 19.2), s('S14', 0.2863, 0.9761, 100.59, 226.38, 334.59, 2000.12, 55.3),
  s('S12', 0.2987, 0.8883, 33.56, 230.1, 317.9, 1995.59, 58.9), s('S13', 0.2641, 0.425, 24.7, 74.5, 245.2, 2004.86, 49), s('S18', 0.2379, 0.471, 110.67, 49.11, 349.46, 1993.86, 41.9),
  s('S21', 0.219, 0.764, 58.8, 259.64, 166.4, 2027.4, 37), s('S9', 0.2724, 0.644, 82.41, 156.6, 150.6, 1976.71, 51.3), s('S23', 0.253, 0.56, 48, 249, 39, 2024.7, 45.8), s('S4', 0.357, 0.3905, 80.33, 258.84, 290.8, 1957.4, 77),
];
/** Earth-to-Sun distances in an arcsecond, that far away. */
export const FAR_PC = 8277, SUNS = 4.3e6;
const R = Math.PI / 180;
/** Place at eccentric anomaly E: left on the sky is east, up is north, z comes towards us. Arcseconds. */
export function spotAt(c: Circler, E: number): Vec3 {
  const x = c.a * (Math.cos(E) - c.e), y = c.a * Math.sqrt(1 - c.e * c.e) * Math.sin(E), [w, n, i] = [c.peri * R, c.node * R, c.i * R], [cw, sw, cn, sn, ci] = [Math.cos(w), Math.sin(w), Math.cos(n), Math.sin(n), Math.cos(i)];
  const north = (cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y, east = (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y;
  return [-east, north, -(sw * x + cw * y) * Math.sin(i)];
}
export function anomaly(c: Circler, year: number): number {
  const t = (year - c.at) / c.years, m = (t - Math.floor(t)) * 2 * Math.PI; let lo = 0, hi = 2 * Math.PI; for (let k = 0; k < 44; k++) { const E = (lo + hi) / 2; if (E - c.e * Math.sin(E) < m) lo = E; else hi = E; } return (lo + hi) / 2;
}
export const spot = (c: Circler, year: number): Vec3 => spotAt(c, anomaly(c, year));
/** How far from the black hole, in Earth-to-Sun distances. */
export const away = (c: Circler, year: number): number => c.a * FAR_PC * (1 - c.e * Math.cos(anomaly(c, year)));
/** km a second. */
export const speed = (c: Circler, year: number): number => 29.785 * Math.sqrt(SUNS * (2 / away(c, year) - 1 / (c.a * FAR_PC)));
/** Kepler's rule turned into a pair of scales: the weight of the middle, in Suns, from one star alone. */
export const weigh = (c: Circler): number => (c.a * FAR_PC) ** 3 / c.years ** 2;
