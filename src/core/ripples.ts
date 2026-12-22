/** Two black holes circling, meeting and ringing, and the ripples they send out. */
import { FITTED, HANFORD, LIVINGSTON, START, STEP } from '../data/ripples';

/** GM/c^3 for the Sun, seconds; GM/c^2, km. */
const SUN_S = 4.925491e-6, SUN_KM = 1.476625, C = 299792.458;
/** Solar masses. */
export interface Pair { a: number; b: number }
/** The first pair ever heard, on 14 September 2015: best values from the GWTC-1 catalogue. */
export const FIRST: Pair = { a: 35.6, b: 30.6 };
/** The growing universe stretched the waves on their way, so they arrive slower by this much. */
export const STRETCH = 1.09;
export const LIGHT_YEARS = 440e6 * 3.26156;

export const total = (p: Pair): number => p.a + p.b;
export const chirp = (p: Pair): number => (p.a * p.b) ** 0.6 / total(p) ** 0.2;
const eta = (p: Pair): number => (p.a * p.b) / total(p) ** 2;
/** Radius of each hole's edge, km. */
export const edge = (m: number): number => 2 * SUN_KM * m;
/** The holes touch, near enough, when they are this far apart, km. */
export const touching = (p: Pair): number => edge(p.a) + edge(p.b);
/** Turns a second at a separation, by Kepler's law. */
export const turns = (p: Pair, km: number): number => (C / (2 * Math.PI)) * Math.sqrt((SUN_KM * total(p)) / km ** 3);
/** Seconds left until they meet, from a separation (Peters 1964, circular orbits). */
export const left = (p: Pair, km: number): number => (5 / 256) * km ** 4 / (C * SUN_KM ** 3 * p.a * p.b * total(p));
/** Separation some seconds before they meet. */
export const apart = (p: Pair, s: number): number => ((256 / 5) * C * SUN_KM ** 3 * p.a * p.b * total(p) * Math.max(0, s)) ** 0.25;
/** The time, before zero separation, at which they touch. Time in this file is measured from there. */
const touch = (p: Pair): number => left(p, touching(p));

/** The merged hole's own note, Hz at the source, and how fast it dies away, s. For a hole spinning at about 0.69 of the limit. */
export const ring = (p: Pair): { hz: number; fade: number } => { const m = (total(p) - lost(p)) * SUN_S; return { hz: 0.0842 / m, fade: 11.7 * m }; };
/** Mass turned into ripples, in Suns. Close to the 3.1 found for the first pair. */
export const lost = (p: Pair): number => 0.19 * total(p) * eta(p);

export interface Moment { /** km between them, 0 once merged. */ km: number; /** Angle turned, radians. */ angle: number; /** Pitch of the waves, Hz at the source: two for every turn. */ hz: number; /** Size of the ripples, 1 at the peak. */ size: number }
/** The state of things, `t` seconds from touching (negative is before). */
export function moment(p: Pair, t: number): Moment {
  const T = touch(p), R = ring(p);
  if (t < 0) {
    const s = T - t, km = apart(p, s), hz = 2 * turns(p, km);
    // The angle still to turn follows from the 5/8 power of the time left.
    const togo = (x: number) => (8 / 5) * x * 2 * Math.PI * turns(p, apart(p, x));
    return { km, angle: -(togo(s) - togo(T)), hz, size: touching(p) / km };
  }
  // From the last orbit's pitch to the ringing hole's own within a few thousandths of a second.
  const f0 = 2 * turns(p, touching(p)), q = 1 - Math.exp(-t / (R.fade * 0.6));
  const hz = f0 + (R.hz - f0) * q, angle = Math.PI * (R.hz * t - (R.hz - f0) * R.fade * 0.6 * q);
  return { km: 0, angle, hz, size: Math.exp(-t / R.fade) };
}
export const wave = (p: Pair, t: number): number => { const m = moment(p, t); return m.size * Math.cos(2 * m.angle); };
/** Seconds during which the ripples are in human hearing or close to it: above 30 Hz on arrival. */
export function heard(p: Pair): number { const km = (SUN_KM * total(p) * (C / (Math.PI * 30 * STRETCH)) ** 2) ** (1 / 3); return Math.max(0, left(p, km) - touch(p)); }

/** Seconds covered by the real recording. */
export const FROM = START, TO = START + STEP * (HANFORD.length - 1);
const pick = (d: readonly number[], t: number): number | null => { const i = (t - START) / STEP, k = Math.floor(i); return k < 0 || k >= d.length - 1 ? null : (d[k]! + (d[k + 1]! - d[k]!) * (i - k)) / 100; };
/** Stretch of space at each detector, in units of one part in 10^21. Livingston is turned over and moved by the 6.9 ms it was early, as in the published figure. */
export const recorded = {
  hanford: (t: number) => pick(HANFORD, t), fitted: (t: number) => pick(FITTED, t),
  livingston: (t: number) => { const v = pick(LIVINGSTON, t - 0.0069); return v === null ? null : -v; },
};
/** When the fitted wave is biggest. */
export const PEAK = START + STEP * FITTED.reduce((best, v, i) => (Math.abs(v) > Math.abs(FITTED[best]!) ? i : best), 0);

/** Samples for the loudspeaker. `pitch` plays it that many times faster. */
export function sound(value: (t: number) => number | null, from: number, to: number, pitch: number, rate: number): Float32Array<ArrayBuffer> {
  const n = Math.max(1, Math.floor(((to - from) / pitch) * rate)), out = new Float32Array(n);
  let top = 1e-9;
  for (let i = 0; i < n; i++) { const v = value(from + (i / rate) * pitch) ?? 0; out[i] = v; top = Math.max(top, Math.abs(v)); }
  const soft = Math.min(n / 2, rate * 0.02);
  for (let i = 0; i < n; i++) out[i] = (out[i]! / top) * 0.7 * Math.min(1, i / soft, (n - 1 - i) / soft);
  return out;
}
