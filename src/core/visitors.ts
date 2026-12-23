/** Things that came from beyond the Sun's family and leave again. Pure: no drawing. AU and days. */
import type { Vec3 } from './vec';
const D = Math.PI / 180, K = 0.01720209895, KMS = 1731.45684;
export interface Visitor { id: string; name: string; /** Closest to the Sun, AU. */ q: number; e: number; i: number; node: number; peri: number; /** When it was closest. */ ms: number; color: string }
export const VISITORS: readonly Visitor[] = [
  { id: 'oumuamua', name: 'ʻOumuamua', q: 0.255916, e: 1.20113, i: 122.74, node: 24.597, peri: 241.811, ms: Date.UTC(2017, 8, 9, 12), color: '#ff9b6b' },
  { id: 'borisov', name: 'Borisov', q: 2.00652, e: 3.3565, i: 44.053, node: 308.15, peri: 209.12, ms: Date.UTC(2019, 11, 8, 13, 33), color: '#8fd0ff' },
  { id: 'atlas', name: 'ATLAS', q: 1.3564, e: 6.12347, i: 175.24, node: 323.03, peri: 128.8, ms: Date.UTC(2025, 9, 29, 11, 45), color: '#a8f0a0' },
];
/** Where it is this many days after its closest point. */
export function whereabouts(v: Visitor, days: number): Vec3 {
  const a = v.q / (v.e - 1), M = (K * days) / a ** 1.5; let H = Math.asinh(M / v.e);
  for (let k = 0; k < 40; k++) { const d = (v.e * Math.sinh(H) - H - M) / (v.e * Math.cosh(H) - 1); H -= d; if (Math.abs(d) < 1e-13) break; }
  return turned(v, a * (v.e - Math.cosh(H)), a * Math.sqrt(v.e * v.e - 1) * Math.sinh(H));
}
function turned(v: Visitor, x: number, y: number): Vec3 {
  const cw = Math.cos(v.peri * D), sw = Math.sin(v.peri * D), cn = Math.cos(v.node * D), sn = Math.sin(v.node * D), ci = Math.cos(v.i * D), si = Math.sin(v.i * D), p = x * cw - y * sw, q = x * sw + y * cw;
  // World axes: x to the spring point, y up out of the plane, z the other way from ecliptic y.
  return [p * cn - q * ci * sn, q * si, -(p * sn + q * ci * cn)];
}
/** The way it came from, far out: a direction on the sky. */
export function from(v: Visitor): Vec3 { const f = -Math.acos(-1 / v.e); return turned(v, Math.cos(f), Math.sin(f)); }
/** Km a second, that far from the Sun. Without a distance: how fast it moves between the stars. */
export const speedAt = (v: Visitor, au = Infinity): number => K * KMS * Math.sqrt(2 / au + (v.e - 1) / v.q);
/** Degrees by which the Sun turned its path. */
export const turnedBy = (v: Visitor): number => (2 * Math.asin(1 / v.e)) / D;
