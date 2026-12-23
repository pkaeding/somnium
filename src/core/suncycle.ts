/** The Sun's eleven-year beat, and made-up spots that keep to it. Pure: no drawing. */
import { dice } from './made';
import { DEG } from './units';
import type { Vec3 } from './vec';

const DAY = 864e5;
/** Cycle: when it began, how quiet it was then, when it peaked, and how high. Year, month; smoothed sunspot numbers. */
const TABLE: readonly (readonly [number, number, number, number, number, number])[] = [
  [1755, 2, 14, 1761, 6, 144], [1766, 6, 18.6, 1769, 9, 193], [1775, 6, 12, 1778, 5, 264], [1784, 9, 15.9, 1788, 2, 235], [1798, 4, 5.3, 1805, 2, 82], [1810, 7, 0, 1816, 5, 81], [1823, 5, 0.1, 1829, 11, 119],
  [1833, 11, 12.2, 1837, 3, 245], [1843, 7, 17.6, 1848, 2, 220], [1855, 12, 6, 1860, 2, 186], [1867, 3, 9.9, 1870, 8, 234], [1878, 12, 3.7, 1883, 12, 124], [1890, 3, 8.3, 1894, 1, 147], [1902, 1, 4.5, 1906, 2, 107],
  [1913, 7, 2.5, 1917, 8, 176], [1923, 8, 9.3, 1928, 4, 130], [1933, 9, 5.8, 1937, 4, 199], [1944, 2, 12.9, 1947, 5, 219], [1954, 4, 5.1, 1958, 3, 285], [1964, 10, 14.3, 1968, 11, 157], [1976, 3, 17.8, 1979, 12, 233],
  [1986, 9, 13.5, 1989, 11, 213], [1996, 8, 11.2, 2001, 11, 180], [2008, 12, 2.2, 2014, 4, 116], [2019, 12, 1.8, 2024, 10, 161],
];
export interface Cycle { n: number; start: number; low: number; peak: number; high: number; end: number; next: number }
/** The last one's end is a guess: the usual eleven years. */
export const CYCLES: readonly Cycle[] = TABLE.map(([y, m, low, py, pm, high], i) => { const q = TABLE[i + 1]; return { n: i + 1, start: Date.UTC(y, m - 1, 15), low, peak: Date.UTC(py, pm - 1, 15), high, end: q ? Date.UTC(q[0], q[1] - 1, 15) : Date.UTC(2030, 11, 15), next: q ? q[2] : 3 }; });
export const [FIRST, LAST] = [CYCLES[0]!.start, CYCLES.at(-1)!.end];
export const cycleAt = (ms: number): Cycle => CYCLES.reduce((a, c) => (c.start <= ms ? c : a), CYCLES[0]!);
/** Smoothed sunspot number: a curve drawn through each measured low and high. It climbs faster than it falls. */
export function activity(ms: number): number {
  const c = cycleAt(ms), t = Math.min(LAST, Math.max(FIRST, ms));
  if (t < c.peak) return c.low + (c.high - c.low) * (1 - Math.cos((Math.PI * (t - c.start)) / (c.peak - c.start))) / 2;
  return c.next + (c.high - c.next) * (1 + Math.cos(Math.PI * ((t - c.peak) / (c.end - c.peak)) ** 0.6)) / 2;
}
/** Degrees a day at a latitude, as the stars see it: the middle laps the poles. */
export const spinRate = (lat: number): number => 14.38 - 2.96 * Math.sin(lat * DEG) ** 2;
/** Days to come round again as seen from the moving Earth. */
export const lap = (lat: number): number => 360 / (spinRate(lat) - 0.9856);

export interface Group { born: number; /** Days it lasts. */ life: number; lat: number; lon: number; /** Radius of its main spot at its biggest, degrees on the Sun. */ size: number; seed: number }
const cache = new Map<number, Group[]>();
/** Groups that appear on one day. Invented, but in the usual number, places and sizes. */
export function births(day: number): Group[] {
  const old = cache.get(day); if (old) return old;
  const ms = day * DAY, d = dice(((Math.imul(day, 2654435761) >>> 0) % 2147483645) + 1), c = cycleAt(ms), rate = activity(ms) / 75, out: Group[] = [];
  let n = Math.floor(rate) + (d() < rate % 1 ? 1 : 0);
  // Early ones break out far from the equator, later ones ever closer.
  const mid = 27 * Math.exp(-(ms - c.start) / DAY / 365.25 / 8.5);
  while (n-- > 0) { const big = d() ** 5; out.push({ born: day + d(), life: 3 + 40 * big + 6 * d(), lat: (d() < 0.5 ? -1 : 1) * Math.max(2, mid + (d() + d() + d() - 1.5) * 9), lon: d() * 360, size: 0.35 + 2.1 * big + 0.4 * d(), seed: d() }); }
  if (cache.size > 40000) cache.clear();
  cache.set(day, out);
  return out;
}
export interface Spot { dir: Vec3; /** Radians. */ r: number }
/** Spots now, facing any way. `x` points at us, `y` up the Sun's axis. */
export function spots(ms: number): { groups: number; facing: number; list: Spot[] } {
  const t = ms / DAY, list: Spot[] = []; let groups = 0, facing = 0;
  for (let k = Math.floor(t); k > t - 52; k--) for (const g of births(k)) {
    const age = (t - g.born) / g.life; if (age < 0 || age > 1) continue;
    const grown = Math.min(1, age * 5) * Math.min(1, (1 - age) * 1.6), lon = g.lon + (spinRate(g.lat) - 0.9856) * (t - g.born), at = (la: number, lo: number): Vec3 => [Math.cos(la * DEG) * Math.cos(lo * DEG), Math.sin(la * DEG), -Math.cos(la * DEG) * Math.sin(lo * DEG)];
    groups++; if (at(g.lat, lon)[0] > 0.1) facing++;
    // A pair, the leader a little nearer the equator, with small fry between.
    const wide = 2.5 + g.size * 2.4, side = Math.sign(g.lat);
    list.push({ dir: at(g.lat - side * wide * 0.12, lon + wide / 2), r: g.size * grown * DEG }, { dir: at(g.lat + side * wide * 0.12, lon - wide / 2), r: g.size * 0.7 * Math.min(1, age * 5) * Math.max(0, 1 - age * 1.3) * DEG }, { dir: at(g.lat + (g.seed - 0.5) * 3, lon + (g.seed - 0.5) * wide * 0.5), r: 0.25 * grown * DEG });
  }
  return { groups, facing, list: list.filter((s) => s.r > 0.001) };
}
/** Inside: share of the way out, millions of degrees, times as dense as water. After the standard solar model. */
const INSIDE: readonly (readonly [number, number, number])[] = [[0, 15.7, 150], [0.1, 13.1, 88], [0.2, 9.35, 35], [0.3, 6.8, 12], [0.4, 5.1, 3.9], [0.5, 3.93, 1.32], [0.6, 3.1, 0.5], [0.71, 2.2, 0.19], [0.8, 1.37, 0.09], [0.9, 0.6, 0.026], [0.97, 0.16, 0.003], [1, 0.0058, 2e-7]];
export function inside(r: number): { heat: number; density: number; zone: 'core' | 'glow' | 'boil' } {
  const i = Math.max(0, INSIDE.findIndex((q) => q[0] >= r) - 1), [a, b] = [INSIDE[i]!, INSIDE[i + 1]!], u = Math.min(1, Math.max(0, (r - a[0]) / (b[0] - a[0])));
  return { heat: a[1] + (b[1] - a[1]) * u, density: a[2] ** (1 - u) * b[2] ** u, zone: r < 0.25 ? 'core' : r < 0.71 ? 'glow' : 'boil' };
}
/** A drunkard's walk from the middle to the top of the glowing zone, drawn flat. A cartoon: the real one has far too many steps to draw. */
export function wander(steps = 900): [number, number][] {
  const d = dice(5), out: [number, number][] = [[0.02, 0.01]]; let [x, y] = out[0]!;
  for (let i = 1; i < steps; i++) {
    const a = d() * 2 * Math.PI, far = (i / steps) * 0.71, r = Math.hypot(x, y), pull = (far - r) * 0.12;
    x += Math.cos(a) * 0.022 + (x / (r || 1)) * pull; y += Math.sin(a) * 0.022 + (y / (r || 1)) * pull;
    x = Math.max(0.01, x); out.push([x, y]);
  }
  const [ux, uy] = [x / Math.hypot(x, y), y / Math.hypot(x, y)];
  for (let r = Math.hypot(x, y); r < 1.6; r += 0.02) out.push([ux * r, uy * r]);
  return out;
}
