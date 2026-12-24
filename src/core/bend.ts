/** Triangles and beams on curved sheets. Pure: no drawing. `k` is the curvature: above 0 like a ball, below 0 like a saddle. */
import type { Vec3 } from './vec';
export const SIDE = 0.95;
const flat = (k: number) => Math.abs(k) < 1e-4;
const S = (k: number, r: number) => (flat(k) ? r : k > 0 ? Math.sin(r * Math.sqrt(k)) / Math.sqrt(k) : Math.sinh(r * Math.sqrt(-k)) / Math.sqrt(-k));
const C = (k: number, r: number) => (flat(k) ? 1 : k > 0 ? Math.cos(r * Math.sqrt(k)) : Math.cosh(r * Math.sqrt(-k)));
/** A place on the sheet: how far from the middle, and which way. */
export type Spot = readonly [r: number, turn: number];
/** Set out from the middle's reach: start at distance `r` in direction `turn`, head off at `aim` from straight outward, go `d`. */
export function walk(k: number, [r, turn]: Spot, aim: number, d: number): Spot {
  if (flat(k)) { const x = r + d * Math.cos(aim), y = d * Math.sin(aim); return [Math.hypot(x, y), turn + Math.atan2(y, x)]; }
  const x = S(k, r) * C(k, d) + C(k, r) * S(k, d) * Math.cos(aim), y = S(k, d) * Math.sin(aim), q = Math.hypot(x, y) * Math.sqrt(Math.abs(k)), c = C(k, r) * C(k, d) - k * S(k, r) * S(k, d) * Math.cos(aim);
  return [(k > 0 ? Math.atan2(q, c) : Math.asinh(q)) / Math.sqrt(Math.abs(k)), turn + Math.atan2(y, x)];
}
/** Each corner angle, in degrees, of an equal-sided triangle whose corners are `r` from its middle. */
export function corner(k: number, r = SIDE): number { return (2 * half(k, r) * 180) / Math.PI; }
function half(k: number, r: number): number { return Math.atan2(1, C(k, r) * Math.tan(Math.PI / 3)); }
/** The straightest line between neighbouring corners. */
export function side(k: number, i: number, n = 24, r = SIDE): Spot[] {
  const from: Spot = [r, (i * 2 * Math.PI) / 3 + Math.PI / 2], aim = Math.PI - half(k, r); let lo = 0, hi = 3 * r;
  const end = from[1] + (2 * Math.PI) / 3; for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; if (walk(k, from, aim, m)[1] < end) lo = m; else hi = m; }
  return Array.from({ length: n + 1 }, (_, j) => walk(k, from, aim, (lo * j) / n));
}
/** Where it is drawn. The ball is exact. The saddle is a likeness: no true one fits in ordinary space. */
export function place(k: number, [r, t]: Spot): Vec3 { if (k >= 0) return [S(k, r) * Math.cos(t), flat(k) ? 0 : (C(k, r) - 1) / k + 0.35 * k, S(k, r) * Math.sin(t)]; return [r * Math.cos(t), -0.5 * k * r * r * Math.cos(2 * t), r * Math.sin(t)]; }
/** How far apart two beams are after going `d`, if they set out side by side, `gap` apart. */
export const gap = (k: number, d: number, start: number): number => { const s = S(k, start / 2) * C(k, d); return flat(k) ? start : (2 * (k > 0 ? Math.asin(s * Math.sqrt(k)) : Math.asinh(s * Math.sqrt(-k)))) / Math.sqrt(Math.abs(k)); };
/** One beam, setting out from the left edge, `off` to one side. */
export function beam(k: number, off: number, length: number, n = 41): Spot[] { return Array.from({ length: n + 1 }, (_, j) => { const d = (length * j) / n, back = 1.15, s0: Spot = walk(k, [back, Math.PI], Math.PI, d), y = gap(k, d, 2 * Math.abs(off)) / 2, ahead = d > back; return walk(k, s0, ((ahead ? 1 : -1) * Math.sign(off) * Math.PI) / 2, y); }); }
