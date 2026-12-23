/** One turn against one day, how the day has grown, and why clocks once needed extra seconds. */
import { DEG } from './units';

/** Days (86400 s). A turn is measured against the stars; a minus sign means it turns backwards. */
export interface Turner { id: 'earth' | 'mercury' | 'venus' | 'mars' | 'jupiter'; name: string; turn: number; year: number; /** How much too far along its orbit it is drawn, so that the difference shows. */ far: number }
export const TURNERS: readonly Turner[] = [
  { id: 'earth', name: 'Earth', turn: 0.99726968, year: 365.256, far: 30 },
  { id: 'mercury', name: 'Mercury', turn: 58.6462, year: 87.9691, far: 1 },
  { id: 'venus', name: 'Venus', turn: -243.0185, year: 224.701, far: 1 },
  { id: 'mars', name: 'Mars', turn: 1.02595676, year: 686.98, far: 50 },
  { id: 'jupiter', name: 'Jupiter', turn: 0.41354, year: 4332.59, far: 800 },
];
const between = (turn: number, year: number) => Math.abs(1 / (1 / turn - 1 / year));
/** Noon to noon. */
export const noonToNoon = (p: Turner): number => between(p.turn, p.year);
/** The same, for the drawing, where the orbit is hurried along. */
export const drawnNoon = (p: Turner): number => between(p.turn, p.year / p.far);
/** Angles in the drawing after `t` days, starting at noon at the marker. The planet starts at angle 0 from the Sun. */
export const drawn = (p: Turner, t: number): { along: number; marker: number } => ({ along: (2 * Math.PI * t * p.far) / p.year, marker: Math.PI + (2 * Math.PI * t) / p.turn });
/** Height of the Sun over the marker: 1 at noon, -1 at midnight. */
export const sunUp = (p: Turner, t: number): number => { const d = drawn(p, t); return -Math.cos(d.marker - d.along); };

/** Hours in a day as read from the rocks, oldest last. `ago` in millions of years. */
export const EVIDENCE: readonly { ago: number; hours: number; error: number; what: string }[] = [
  { ago: 0, hours: 24, error: 0, what: 'today' },
  { ago: 70, hours: 8766 / 372, error: 0.06, what: 'daily layers in the shell of a clam-like animal, 372 to a year' },
  { ago: 380, hours: 8766 / 400, error: 0.7, what: 'fine growth lines on fossil corals, about 400 to a year' },
  { ago: 1400, hours: 18.68, error: 0.25, what: 'the beat of Earth’s wobble, kept in layers of seabed mud' },
  { ago: 2460, hours: 16.9, error: 0.2, what: 'the same beat, in banded iron rock in Australia' },
];
export const OLDEST = 2460;
/** The evidence joined up, with no more bends than it needs (a monotone cubic). */
export function dayThen(ago: number): number {
  const p = EVIDENCE, x = Math.max(0, Math.min(OLDEST, ago));
  const s = p.slice(1).map((q, i) => (q.hours - p[i]!.hours) / (q.ago - p[i]!.ago));
  const m = p.map((_, i) => (i === 0 ? s[0]! : i === p.length - 1 ? s[i - 1]! : 2 / (1 / s[i - 1]! + 1 / s[i]!)));
  const i = Math.max(0, p.findIndex((q) => q.ago >= x) - 1), a = p[i]!, b = p[i + 1]!, h = b.ago - a.ago, t = (x - a.ago) / h;
  return a.hours * (1 + 2 * t) * (1 - t) ** 2 + h * m[i]! * t * (1 - t) ** 2 + b.hours * t * t * (3 - 2 * t) + h * m[i + 1]! * t * t * (t - 1);
}
export const daysInYear = (hours: number): number => 8766 / hours;

/** What Earth's spin loses, the Moon's orbit gains. SI units; the Sun's share is left out. */
const SPUN = 8.034e37, MASS = 7.346e22 * (1 - 0.01215), GM = 4.0350e14, NOW_M = 3.844e8;
export function moonKm(hours: number): number {
  const w = (h: number) => (2 * Math.PI) / (h * 3600) * 1.00274, L = MASS * Math.sqrt(GM * NOW_M) - SPUN * (w(hours) - w(24));
  return (L / MASS) ** 2 / GM / 1000;
}

/** Every leap second there has been: the last day of these months. */
export const LEAPS: readonly (readonly [number, 6 | 12])[] = [
  [1972, 6], [1972, 12], [1973, 12], [1974, 12], [1975, 12], [1976, 12], [1977, 12], [1978, 12], [1979, 12], [1981, 6], [1982, 6], [1983, 6], [1985, 6], [1987, 12],
  [1989, 12], [1990, 12], [1992, 6], [1993, 6], [1994, 6], [1995, 12], [1997, 6], [1998, 12], [2005, 12], [2008, 12], [2012, 6], [2015, 6], [2016, 12]];
export const leapsBy = (year: number): number => LEAPS.filter(([y, m]) => y + m / 12 <= year).length;

/** The total eclipse written down in Babylon on 15 April 136 BC. */
export const BABYLON = { lat: 32.54, lon: 44.42, /** How far west a steady Earth would have put it, degrees. */ west: 49, years: 2161 };
/** Earth's clock against a perfect one, for a given shift. */
export const hoursOff = (degrees: number): number => degrees / 15.041;
/** Seconds behind that build up in `centuries` if every day is 1.78 ms longer than the same day a century before. */
export const builtUp = (centuries: number): number => 0.5 * 1.78e-3 * 36525 * centuries ** 2;
export const rad = (d: number): number => d * DEG;
