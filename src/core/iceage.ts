/** Orbit, sunlight and ice over the last two million years. Pure: no drawing. */
import { DEG } from './units';

export interface Climate {
  /** Index is thousands of years ago. e: how oval the orbit is. tilt: of the axis, radians. peri: where in its orbit Earth is nearest the Sun, radians from the March equinox point. */
  orbit: { e: number[]; tilt: number[]; peri: number[] };
  /** Heavy oxygen in deep-sea shells, per mille. More means more ice and a colder sea. Every thousand years. */
  ocean: number[];
  /** Degrees C from the last thousand years' average, every thousand years to 800. */
  antarctica: number[];
  /** [years ago, degrees C] at the top of the Greenland ice. */
  greenland: [number, number][];
}
/** Value at a time between the thousand-year steps. */
export function at(series: readonly number[], ka: number): number {
  const t = Math.max(0, Math.min(series.length - 1, ka)), i = Math.min(series.length - 2, Math.floor(t));
  return series[i]! + (t - i) * (series[i + 1]! - series[i]!);
}
/** Value at a time in uneven, time-ordered samples. */
export function sample(pairs: readonly [number, number][], t: number): number {
  let lo = 0, hi = pairs.length - 1;
  if (t <= pairs[lo]![0]) return pairs[lo]![1];
  if (t >= pairs[hi]![0]) return pairs[hi]![1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pairs[m]![0] <= t) lo = m; else hi = m; }
  const [a, b] = [pairs[lo]!, pairs[hi]!];
  return b[0] === a[0] ? a[1] : a[1] + ((t - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
}
const SUN = 1361;
/** Sunlight on the longest day, averaged over the 24 hours, watts per square metre at the top of the air. */
export function juneSun(e: number, tilt: number, peri: number, lat = 65): number {
  // In June Earth is a quarter turn past the March equinox point, as the Sun appears to move; Earth itself is opposite.
  const r = (1 - e * e) / (1 + e * Math.cos(Math.PI / 2 - peri - Math.PI));
  const c = -Math.tan(lat * DEG) * Math.tan(tilt);
  const h = Math.acos(Math.max(-1, Math.min(1, c)));
  return (SUN / Math.PI / (r * r)) * (h * Math.sin(lat * DEG) * Math.sin(tilt) + Math.cos(lat * DEG) * Math.cos(tilt) * Math.sin(h));
}
export function sunAt(c: Climate, ka: number): number {
  // The nearest-the-Sun point goes round and round, so step to the nearest whole entry's neighbours without crossing the join.
  const i = Math.max(0, Math.min(c.orbit.e.length - 2, Math.floor(ka))), f = Math.max(0, Math.min(1, ka - i));
  const one = (k: number) => juneSun(c.orbit.e[k]!, c.orbit.tilt[k]!, c.orbit.peri[k]!);
  return one(i) + f * (one(i + 1) - one(i));
}
/** 0 is as little ice as now, 1 is as much as 20,000 years ago. */
export const iceShare = (oxygen: number): number => Math.max(0, Math.min(1, (oxygen - 3.23) / (5.02 - 3.23)));
/** Metres the sea stood below today's level, taking 125 at the peak of the last ice age. */
export const seaDrop = (share: number): number => 125 * share;
