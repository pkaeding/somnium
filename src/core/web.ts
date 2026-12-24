/** How gravity draws nearly even matter into threads and knots. Pure: no drawing. A box of space, 32 cells a side, that wraps round. */
import { rng } from './galaxy';
export const N = 32, COUNT = N ** 3, BOX_MPC = 150, SHOTS = 41, START = 0.04;
const OM = 0.315, OL = 0.685, H = 0.674, TAU = 2 * Math.PI;
const COS = Float64Array.from({ length: N }, (_, i) => Math.cos((TAU * i) / N)), SIN = Float64Array.from({ length: N }, (_, i) => Math.sin((TAU * i) / N));
/** One line of a Fourier transform, in place. */
function line(re: Float64Array, im: Float64Array, at: number, step: number, sign: number) {
  for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { const a = at + i * step, b = at + j * step; const x = re[a]!, y = im[a]!; re[a] = re[b]!; im[a] = im[b]!; re[b] = x; im[b] = y; } }
  for (let len = 2; len <= N; len *= 2) for (let k = 0; k < len / 2; k++) { const c = COS[(k * N) / len]!, s = sign * SIN[(k * N) / len]!; for (let i = k; i < N; i += len) { const a = at + i * step, b = a + (len / 2) * step, x = re[b]! * c - im[b]! * s, y = re[b]! * s + im[b]! * c; re[b] = re[a]! - x; im[b] = im[a]! - y; re[a] = re[a]! + x; im[a] = im[a]! + y; } }
}
export function fourier(re: Float64Array, im: Float64Array, sign: 1 | -1): void {
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) line(re, im, (a * N + b) * N, 1, sign);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) line(re, im, a * N * N + b, N, sign);
  for (let a = 0; a < N * N; a++) line(re, im, a, N * N, sign);
  if (sign > 0) for (let i = 0; i < COUNT; i++) { re[i]! /= COUNT; im[i]! /= COUNT; }
}
const wave = (i: number) => ((i < N / 2 ? i : i - N) * TAU) / N;
const each = (f: (i: number, k2: number) => void) => { for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) f(i, wave(x) ** 2 + wave(y) ** 2 + wave(z) ** 2); };
const SOFT = new Float64Array(COUNT); each((i, k2) => { SOFT[i] = k2 ? -1 / k2 : 0; });
/** How strong ripples of each size were (Bardeen and others, 1986). k per Mpc. */
const strength = (k: number) => { const q = k / (OM * H * H), t = Math.log(1 + 2.34 * q) / (2.34 * q) / (1 + 3.89 * q + (16.1 * q) ** 2 + (5.46 * q) ** 3 + (6.71 * q) ** 4) ** 0.25; return k ** 0.965 * t * t; };
/** The starting ripples, as they would stand today had they only grown in step: 0.81 on the usual scale. */
export function ripples(seed: number): Float64Array {
  const r = rng(seed), re = new Float64Array(COUNT), im = new Float64Array(COUNT); let sum = 0;
  for (let i = 0; i < COUNT; i++) re[i] = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
  fourier(re, im, -1);
  each((i, k2) => { if (!k2) { re[i] = im[i] = 0; return; } const k = (Math.sqrt(k2) * N) / BOX_MPC, p = strength(k), x = (k * 8) / H, w = (3 * (Math.sin(x) - x * Math.cos(x))) / x ** 3; re[i]! *= Math.sqrt(p); im[i]! *= Math.sqrt(p); sum += p * w * w; });
  fourier(re, im, 1); const by = 0.81 / Math.sqrt(sum / COUNT); return re.map((v) => v * by);
}
const wrap = (v: number) => v - N * Math.floor(v / N);
/** Visit the eight cells round a point, with each one's share. */
function cells(p: ArrayLike<number>, i: number, f: (cell: number, share: number) => void) {
  const x = Math.floor(p[i]!), y = Math.floor(p[i + 1]!), z = Math.floor(p[i + 2]!), a = p[i]! - x, b = p[i + 1]! - y, c = p[i + 2]! - z, m = N - 1;
  for (let q = 0; q < 8; q++) f((((z + (q >> 2)) & m) * N + ((y + ((q >> 1) & 1)) & m)) * N + ((x + (q & 1)) & m), (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c));
}
/** Matter in each cell, where 1 is the average. */
export function crowd(p: ArrayLike<number>): Float64Array { const d = new Float64Array(COUNT); for (let i = 0; i < COUNT; i++) cells(p, i * 3, (c, s) => { d[c]! += s; }); return d; }
/** The pull along x, y and z in every cell, for a map of how far each is above the average. */
function pull(d: Float64Array): Float64Array[] {
  const re = d.slice(), im = new Float64Array(COUNT); fourier(re, im, -1); for (let i = 0; i < COUNT; i++) { re[i]! *= SOFT[i]!; im[i]! *= SOFT[i]!; } fourier(re, im, 1);
  const m = N - 1; return [1, N, N * N].map((step) => { const g = new Float64Array(COUNT), span = m * step; for (let i = 0; i < COUNT; i++) { const c = i & span; g[i] = -(re[i - c + ((c + step) & span)]! - re[i - c + ((c - step) & span)]!) / 2; } return g; });
}
export interface Web { shots: Float32Array[]; crowds: Float64Array[]; knot: number }
/** Follow every lump from a nearly even start until today. */
export function web(seed = 1970): Web {
  const p = new Float64Array(COUNT * 3), w = new Float64Array(COUNT * 3), g0 = pull(ripples(seed)), shots: Float32Array[] = [], crowds: Float64Array[] = [];
  for (let i = 0; i < COUNT; i++) { const c = [i & (N - 1), (i >> 5) & (N - 1), i >> 10]; for (let a = 0; a < 3; a++) { const s = g0[a]![i]!; p[i * 3 + a] = wrap(c[a]! + START * s); w[i * 3 + a] = START ** 1.5 * s; } }
  const keep = () => { shots.push(Float32Array.from(p)); crowds.push(crowd(p)); }, da = (1 - START) / (SHOTS - 1);
  const drift = (a: number, b: number) => { const by = 2 * (a ** -0.5 - b ** -0.5); for (let i = 0; i < p.length; i++) p[i] = wrap(p[i]! + w[i]! * by); };
  keep();
  for (let s = 1; s < SHOTS; s++) { const a = START + (s - 1) * da, b = a + da, mid = a + da / 2; drift(a, mid); const g = pull(crowd(p).map((v) => v - 1)), by = 3 * (Math.sqrt(b) - Math.sqrt(a)); for (let i = 0; i < COUNT; i++) { let x = 0, y = 0, z = 0; cells(p, i * 3, (c, q) => { x += g[0]![c]! * q; y += g[1]![c]! * q; z += g[2]![c]! * q; }); w[i * 3]! += x * by; w[i * 3 + 1]! += y * by; w[i * 3 + 2]! += z * by; } drift(mid, b); keep(); }
  const last = crowds.at(-1)!; let knot = 0; for (let i = 0; i < COUNT; i++) if (last[i]! > last[knot]!) knot = i;
  return { shots, crowds, knot };
}
/** The share of space holding less than `below` of the average. */
export const emptyShare = (d: Float64Array, below = 0.5): number => d.reduce((n, v) => n + (v < below ? 1 : 0), 0) / COUNT;
/** Ripples have grown this much compared with today, when space was `a` of its present size (Carroll and others, 1992). */
const rawGrowth = (a: number) => { const e = OM / a ** 3 + OL, m = OM / a ** 3 / e, l = OL / e; return (a * 2.5 * m) / (m ** (4 / 7) - l + (1 + m / 2) * (1 + l / 70)); };
export const growth = (a: number): number => rawGrowth(a) / rawGrowth(1);
/** Billions of years after the beginning, when ripples had grown to `d` of what they are today. */
export function age(d: number): number { let lo = 0.001, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (growth(m) < d) lo = m; else hi = m; } return ((2 / 3 / Math.sqrt(OL)) * Math.asinh(Math.sqrt(OL / OM) * lo ** 1.5) * 977.8) / (H * 100); }
