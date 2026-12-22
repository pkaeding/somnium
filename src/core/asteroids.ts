/** Asteroids that come near Earth. Pure: no drawing. */
import { orbitFromElements, orbitState, type Orbit } from './kepler';
import { DEG } from './units';
import type { Vec3 } from './vec';

export interface Rocks { epoch: number; /** e, a, tilt, node, argument, mean anomaly: degrees. */ rocks: number[][]; apophis: { start: number; stepDays: number; km: number[][] } }
const DAY = 86400000;
export const toJd = (ms: number): number => ms / DAY + 2440587.5;
export const fromJd = (jd: number): number => (jd - 2440587.5) * DAY;

export const rockOrbits = (r: Rocks): Orbit[] => r.rocks.map(([e, a, i, om, w, m]) =>
  orbitFromElements({ a: a!, e: e!, i: i! * DEG, node: om! * DEG, peri: w! * DEG, M0: m! * DEG, epoch: r.epoch }));
/** Place of one, AU from the Sun. The planets' tugs are left out, so it drifts over many decades. */
export const rockAt = (o: Orbit, ms: number): Vec3 => orbitState(o, toJd(ms)).r;
/** Does its path reach in and out past Earth's? */
export const crosses = (o: Orbit): boolean => o.a * (1 - o.e) < 1.0167 && o.a * (1 + o.e) > 0.9833;

/** Closest pass of Apophis, 13 April 2029 at 21:46 UTC. */
export const APOPHIS_CLOSEST = Date.UTC(2029, 3, 13, 21, 46);
const world = (p: number[]): Vec3 => [p[0]!, p[2]!, -p[1]!];
export const apophisPath = (r: Rocks): Vec3[] => r.apophis.km.map(world);
/** Where Apophis is from Earth's centre, km in world axes, or null outside those few days. */
export function apophisAt(r: Rocks, ms: number): Vec3 | null {
  const { start, stepDays, km } = r.apophis;
  const x = (toJd(ms) - start) / stepDays, n = km.length - 1;
  if (!(x >= 0 && x <= n)) return null;
  const i = Math.min(n - 1, Math.floor(x)), t = x - i;
  const p = (k: number, c: number) => km[Math.max(0, Math.min(n, k))]![c]!;
  // A smooth curve through four neighbours. Straight steps would cut the corner by hundreds of km.
  return world([0, 1, 2].map((c) => { const [a, b, d, e] = [p(i - 1, c), p(i, c), p(i + 1, c), p(i + 2, c)]; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }));
}

/** [metres across, years between hits somewhere on Earth], round published estimates. */
const RATE: readonly [number, number][] = [[4, 1], [20, 60], [50, 1500], [140, 20000], [1000, 600000], [10000, 1e8]];
/** Average years between hits by something this big or bigger. */
export function yearsBetween(m: number): number {
  const i = Math.max(1, Math.min(RATE.length - 1, RATE.findIndex(([d]) => d >= m) === -1 ? RATE.length - 1 : RATE.findIndex(([d]) => d >= m)));
  const [[a, ya], [b, yb]] = [RATE[i - 1]!, RATE[i]!];
  return ya * (yb / ya) ** (Math.log(m / a) / Math.log(b / a));
}
/** Crater width in km, scaled down from Chicxulub. Zero for stony rocks that burst in the air. */
export const craterKm = (m: number): number => (m < 60 ? 0 : 180 * (m / 12000) ** 0.95);
/** Share of those this big or bigger already found, 0 to 1, from NASA's counts and estimates. */
export const foundShare = (m: number): number => {
  const pts: [number, number][] = [[20, 0.005], [50, 0.07], [140, 0.45], [1000, 0.95], [10000, 1]];
  if (m <= 20) return 0.005;
  const i = Math.max(1, pts.findIndex(([d]) => d >= m));
  const [[a, fa], [b, fb]] = [pts[i - 1]!, pts[i]!];
  return fa + ((fb - fa) * Math.log(m / a)) / Math.log(b / a);
};
