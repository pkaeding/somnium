/** Linking dishes across the Earth, and turning what they hear into a picture. Pure: no drawing. */
import { raDecToWorld } from './frames';
import { dice } from './made';
import { DEG } from './units';
import type { Vec3 } from './vec';

export const WAVE_M = 1.3e-3;
/** Micro-arcseconds in a radian. */
export const MUAS = (180 / Math.PI) * 3600e6;
export const EARTH_M = 6.371e6;
export const M87 = { ra: 187.706, dec: 12.391, /** Ring across, micro-arcseconds. */ ring: 42 };
export const toM87: Vec3 = raDecToWorld(M87.ra, M87.dec);
/** Finest detail for dishes this far apart, micro-arcseconds. */
export const detail = (metres: number): number => (WAVE_M / metres) * MUAS;
/** Size on the sky of something `size` wide, `away` off, same units. */
export const looks = (size: number, away: number): number => (size / away) * MUAS;

export interface Dish { id: string; name: string; lat: number; lon: number }
const D = {
  chile: { id: 'chile', name: 'Chile', lat: -23.03, lon: -67.75 }, arizona: { id: 'arizona', name: 'Arizona', lat: 32.7, lon: -109.89 }, hawaii: { id: 'hawaii', name: 'Hawaiʻi', lat: 19.82, lon: -155.48 },
  mexico: { id: 'mexico', name: 'Mexico', lat: 18.99, lon: -97.31 }, spain: { id: 'spain', name: 'Spain', lat: 37.07, lon: -3.39 },
  greenland: { id: 'greenland', name: 'Greenland', lat: 76.53, lon: -68.7 }, france: { id: 'france', name: 'France', lat: 44.63, lon: 5.91 }, kitt: { id: 'kitt', name: 'Kitt Peak', lat: 31.96, lon: -111.61 },
} satisfies Record<string, Dish>;
/** Evenly scattered over the globe. */
const everywhere: Dish[] = Array.from({ length: 24 }, (_, i) => ({ id: `e${i}`, name: '', lat: Math.asin(1 - (2 * i + 1) / 24) / DEG, lon: ((i * 137.508 + 180) % 360) - 180 }));
export const ARRAYS: readonly { id: string; name: string; dishes: readonly Dish[]; text: string }[] = [
  { id: 'one', name: 'One dish', dishes: [D.chile], text: 'The sharpest single dish sees no detail at all. It can only say how bright the spot is' },
  { id: 'two', name: 'Two dishes', dishes: [D.chile, D.spain], text: 'One pair gives stripes. It knows how fine the detail is in one direction, and nothing about the others' },
  { id: 'first', name: 'The first picture, 2017', dishes: [D.chile, D.arizona, D.hawaii, D.mexico, D.spain], text: 'Seven telescopes in five places. An eighth, at the South Pole, was in the array but can never see M87' },
  { id: 'now', name: 'With three more places', dishes: [D.chile, D.arizona, D.hawaii, D.mexico, D.spain, D.greenland, D.france, D.kitt], text: 'Greenland, France and Kitt Peak joined in the years after 2017, and fill some of the holes' },
  { id: 'all', name: 'Imagine: dishes everywhere', dishes: everywhere, text: 'Two dozen spread over the globe, which nobody has. Even so, the picture can be no sharper than the Earth is wide' },
];

/** The night of 11 April 2017, from M87 rising in Spain to setting in Hawaiʻi. */
export const START_MS = Date.UTC(2017, 3, 10, 21);
export const NIGHT_H = 16;
/** Hour angle of M87 at Greenwich, radians. */
export const gha = (ms: number): number => ((280.46062 + 360.98564737 * ((ms - Date.UTC(2000, 0, 1, 12)) / 864e5) - M87.ra) % 360) * DEG;
/** Metres, with x toward the target's hour circle. As seen from M87: u to the east, v to the north, w toward it. */
export function seenFrom(d: Dish, ms: number): Vec3 {
  const h = gha(ms) + d.lon * DEG, la = d.lat * DEG, dc = M87.dec * DEG, x = EARTH_M * Math.cos(la) * Math.cos(h), y = -EARTH_M * Math.cos(la) * Math.sin(h), z = EARTH_M * Math.sin(la);
  return [y, z * Math.cos(dc) - x * Math.sin(dc), x * Math.cos(dc) + z * Math.sin(dc)];
}
/** Can the dish see it, at least 10 degrees up? */
export const up = (d: Dish, ms: number): boolean => seenFrom(d, ms)[2] > EARTH_M * Math.sin(10 * DEG);
export interface Piece { /** Wavelengths. */ u: number; v: number }
/** One piece of the picture for each pair of dishes, every `step` minutes. Each also counts back to front. */
export function pieces(dishes: readonly Dish[], hours: number, step = 20): Piece[] {
  const out: Piece[] = [];
  for (let m = 0; m <= hours * 60; m += step) {
    const at = START_MS + m * 6e4, seen = dishes.filter((d) => up(d, at)).map((d) => seenFrom(d, at));
    for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) out.push({ u: (seen[j]![0] - seen[i]![0]) / WAVE_M, v: (seen[j]![1] - seen[i]![1]) / WAVE_M });
  }
  return out;
}

/** Pictures are N by N, east to the left, over this many micro-arcseconds. */
export const N = 44;
export const FIELD = 130;
export const offset = (i: number): number => ((i + 0.5) / N - 0.5) * FIELD;
/** A made-up ring like the one in M87: brighter along the bottom. Adds up to 1. */
export function ring(): Float64Array {
  const a = new Float64Array(N * N); let sum = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = offset(i), y = -offset(j), r = Math.hypot(x, y);
    sum += a[j * N + i] = Math.exp(-(((r - M87.ring / 2) / 5) ** 2)) * (1 - 0.65 * (y / Math.max(r, 1)) + 0.15 * (x / Math.max(r, 1)));
  }
  return a.map((v) => v / sum);
}
/** Blur by a round spot this wide at half height. */
export function blur(a: Float64Array, fwhm: number): Float64Array {
  const s = (fwhm / FIELD) * N / 2.355; if (s < 0.2) return a.slice();
  const k = Array.from({ length: N * 2 - 1 }, (_, i) => Math.exp(-((i - N + 1) ** 2) / (2 * s * s))), t = k.reduce((p, q) => p + q, 0);
  const run = (b: Float64Array, across: boolean) => { const o = new Float64Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = 0; for (let q = 0; q < N; q++) v += b[across ? j * N + q : q * N + i]! * k[(across ? i : j) - q + N - 1]!; o[j * N + i] = v / t; } return o; };
  return run(run(a, true), false);
}
/** The makers assume that nothing bright lies farther out than this, micro-arcseconds. */
export const WITHIN = 38;
const INSIDE = Float64Array.from({ length: N * N }, (_, k) => (Math.hypot(offset(k % N), offset(Math.floor(k / N))) < WITHIN ? 1 : 0));
const START = INSIDE.map((v) => v / INSIDE.reduce((a, b) => a + b, 0));
/** Finds a picture that fits the pieces, bit by bit. Brightness can't be negative, the total is known, and so is roughly where it is. */
/** Crackle on each piece, as a share of the whole brightness. */
export const CRACKLE = 0.02;
export class Imager {
  image = START;
  rounds = 0;
  private prev = this.image;
  private readonly waves: { cx: Float64Array; sx: Float64Array; cy: Float64Array; sy: Float64Array; re: number; im: number }[];
  constructor(list: readonly Piece[], truth: Float64Array = ring()) {
    // Pieces close together say the same thing: keep one from each small patch.
    const seen = new Set<string>(), CELL = 1 / ((1.6 * FIELD) / MUAS);
    const keep = list.filter((p) => { const f = p.v < 0 || (p.v === 0 && p.u < 0) ? -1 : 1, k = `${Math.round((f * p.u) / CELL)},${Math.round((f * p.v) / CELL)}`; return !seen.has(k) && !!seen.add(k); });
    const rnd = dice(87), hiss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73 * CRACKLE;
    this.waves = [{ u: 0, v: 0 }, ...keep].map(({ u, v }, k) => {
      const f = (k: number, s: number, g: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => g((2 * Math.PI * k * s * offset(i)) / MUAS));
      const w = { cx: f(u, 1, Math.cos), sx: f(u, 1, Math.sin), cy: f(v, -1, Math.cos), sy: f(v, -1, Math.sin), re: 0, im: 0 };
      const [re, im] = this.hear(w, truth); return { ...w, re: re + (k ? hiss() : 0), im: im + (k ? hiss() : 0) };
    });
  }
  get kept(): number { return this.waves.length - 1; }
  private hear(w: { cx: Float64Array; sx: Float64Array; cy: Float64Array; sy: Float64Array }, a: Float64Array): [number, number] {
    let re = 0, im = 0;
    for (let j = 0; j < N; j++) { let c = 0, s = 0; for (let i = 0; i < N; i++) { const v = a[j * N + i]!; c += v * w.cx[i]!; s += v * w.sx[i]!; } re += c * w.cy[j]! - s * w.sy[j]!; im += c * w.sy[j]! + s * w.cy[j]!; }
    return [re, im];
  }
  /** How badly the picture fits, 0 for perfectly. */
  misfit(): number { return Math.sqrt(this.waves.reduce((t, w) => { const [r, i] = this.hear(w, this.image); return t + (r - w.re) ** 2 + (i - w.im) ** 2; }, 0) / this.waves.length); }
  step(): void {
    this.rounds++;
    const m = (this.rounds - 1) / (this.rounds + 2), y = this.image.map((v, k) => v + m * (v - this.prev[k]!)), g = new Float64Array(N * N);
    for (const w of this.waves) {
      const [re, im] = this.hear(w, y), [a, b] = [re - w.re, im - w.im];
      for (let j = 0; j < N; j++) { const p = a * w.cy[j]! + b * w.sy[j]!, q = b * w.cy[j]! - a * w.sy[j]!; for (let i = 0; i < N; i++) g[j * N + i]! += p * w.cx[i]! + q * w.sx[i]!; }
    }
    const h = 1 / (N * N * this.waves.length);
    this.prev = this.image;
    this.image = y.map((v, k) => INSIDE[k]! * Math.max(0, v - h * 3 * g[k]!));
  }
}
/** How alike two pictures are near the middle: 1 for the same, 0 for nothing in common. */
export function alike(a: Float64Array, b: Float64Array): number {
  const size = START.filter((v) => v > 0).length, mean = (x: Float64Array) => x.reduce((p, q, i) => p + q * INSIDE[i]!, 0) / size, [p, q] = [mean(a), mean(b)];
  let [ab, aa, bb] = [0, 0, 0]; a.forEach((v, i) => { if (!INSIDE[i]) return; const [x, y] = [v - p, b[i]! - q]; ab += x * y; aa += x * x; bb += y * y; });
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}
