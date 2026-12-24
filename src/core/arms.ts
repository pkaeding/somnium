/** Why galaxies have arms. Pure: no drawing. Thousands of light-years, millions of years. */
import { rng } from './galaxy';
export const EDGE = 50, SUN = 26.7, ARMS = 2;
/** Turning, radians per million years: nearly all stars go at 230 km/s, so the far ones take longer. */
export const turn = (r: number): number => 0.767 / Math.max(4, r);
export const lap = (r: number): number => (2 * Math.PI) / turn(r);
/** The whole pattern turns together, at the pace of stars 40,000 light-years out. A guess: it is hard to measure. */
export const PATTERN = turn(40);
const LEAN = 2.75;
/** Where the arm is at this distance: outer parts trail behind. */
export const ridge = (r: number, t: number): number => PATTERN * t - LEAN * Math.log(r / 3);
export interface Stars { r: Float32Array; a: Float32Array; n: number }
export function scatter(n: number, seed: number): Stars { const d = rng(seed), r = new Float32Array(n), a = new Float32Array(n); for (let i = 0; i < n; i++) { r[i] = 3 + (EDGE - 3) * d() ** 0.8; a[i] = 2 * Math.PI * d(); } return { r, a, n }; }
/** Stars painted on in two straight arms. */
export function painted(n: number, seed: number): Stars { const s = scatter(n, seed), d = rng(seed + 1); for (let i = 0; i < n; i++) s.a[i] = Math.PI * (i % 2) + (d() - 0.5) * (5 / s.r[i]!); return s; }
/** Where a star is, and how squeezed its neighbourhood: 1 usual, more in an arm. `pull` 0 to 0.15 is how oval the paths are. */
export function place(r: number, a: number, t: number, pull: number): { r: number; a: number; crowd: number } {
  const th = a + turn(r) * t, u = ARMS * (th - ridge(r, t));
  return { r: r * (1 - pull * Math.cos(u)), a: th, crowd: 1 / Math.max(0.12, 1 - pull * Math.cos(u) + pull * ARMS * LEAN * Math.sin(u)) };
}
/** Millions of years between one arm and the next. */
export const between = (r: number): number => (2 * Math.PI) / ARMS / Math.abs(turn(r) - PATTERN);
