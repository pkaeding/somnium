/** Where artificial satellites are, and when one can be seen passing over. Pure: no drawing. */
import { BRIGHT, GEO, GPS, type SatRow } from '../data/satellites';
import { position, spin, type Spin } from './ephemeris';
import { solveKepler } from './kepler';
import { altAz, localFrame } from './observer';
import { DEG, KM_PER_AU } from './units';
import { addScaled, cross, dot, len, norm, scale, sub, type Vec3 } from './vec';

const DAY = 86400000;
export const EARTH_KM = 6371;
const EQUATOR_KM = 6378.137;
const GM = 398600.4418;
const J2 = 1.08262668e-3;
export type SatGroup = 'near' | 'gps' | 'geo';
export interface Satellite {
  name: string; group: SatGroup; epoch: number;
  inc: number; node: number; e: number; perigee: number; M: number; /** Radians a day. */ n: number; quicken: number;
  a: number; nodeRate: number; perigeeRate: number;
  /** Magnitude at 1,000 km, half lit. Rough. */
  mag: number;
}
/** The day the orbits were fetched. */
export const SAT_EPOCH = Date.UTC(2026, 11, 22, 12);
const MAGS: Record<string, number> = { 'ISS (ZARYA)': -1.8, 'CSS (TIANHE)': 0, HST: 2.2 };

function make([name, epoch, inc, node, e, perigee, M, turns, quicken]: SatRow, group: SatGroup): Satellite {
  const n = turns * 2 * Math.PI;
  const a = Math.cbrt(GM / (n / 86400) ** 2);
  const i = inc * DEG;
  // Earth's bulge slowly swings the orbit round.
  const k = (1.5 * J2 * n * (EQUATOR_KM / (a * (1 - e * e))) ** 2);
  return {
    name, group, epoch, inc: i, node: node * DEG, e, perigee: perigee * DEG, M: M * DEG, n, quicken: quicken * 2 * Math.PI, a,
    nodeRate: -k * Math.cos(i), perigeeRate: k * (2 - 2.5 * Math.sin(i) ** 2), mag: MAGS[name] ?? 4,
  };
}
export const SATELLITES: readonly Satellite[] = [...BRIGHT.map((r) => make(r, 'near')), ...GPS.map((r) => make(r, 'gps')), ...GEO.map((r) => make(r, 'geo'))];
export const satellite = (name: string): Satellite => SATELLITES.find((s) => s.name === name)!;
export const periodMs = (s: Satellite): number => ((2 * Math.PI) / s.n) * DAY;

/** Axes of the sky's equator at a date: x to the spring equinox, z along Earth's pole. */
export type EquatorAxes = readonly [Vec3, Vec3, Vec3];
export function equatorAxes(pole: Vec3): EquatorAxes {
  const c = norm(cross(pole, [0, 1, 0]));
  const x = c[0] < 0 ? scale(c, -1) : c;
  return [x, cross(pole, x), pole];
}
/** Position from Earth's centre, km, in world axes. */
export function satPosition(s: Satellite, ms: number, [X, Y, Z]: EquatorAxes): Vec3 {
  const t = (ms - s.epoch) / DAY;
  // Drag cannot be foretold for long, so stop building it up after a month.
  const M = s.M + s.n * t + s.quicken * t * Math.max(-30, Math.min(30, t));
  const E = solveKepler(M, s.e);
  const w = s.perigee + s.perigeeRate * t;
  const node = s.node + s.nodeRate * t;
  const px = s.a * (Math.cos(E) - s.e);
  const py = s.a * Math.sqrt(1 - s.e * s.e) * Math.sin(E);
  const u = px * Math.cos(w) - py * Math.sin(w);
  const v = px * Math.sin(w) + py * Math.cos(w);
  const x = u * Math.cos(node) - v * Math.cos(s.inc) * Math.sin(node);
  const y = u * Math.sin(node) + v * Math.cos(s.inc) * Math.cos(node);
  return addScaled(addScaled(scale(X, x), Y, y), Z, v * Math.sin(s.inc));
}
/** How much of the Sun reaches a satellite: 0 in Earth's shadow, 1 in full light. */
export function sunlit(p: Vec3, toSun: Vec3): number {
  const along = dot(p, toSun);
  if (along > 0) return 1;
  const off = len(addScaled(p, toSun, -along));
  // The edge of the shadow is blurred by the width of the Sun, more so farther out.
  const blur = -along * 0.00465;
  return Math.min(1, Math.max(0, (off - EARTH_KM + blur) / (2 * blur + 1)));
}
/** Brightness in the sky, for a ball lit from one side. */
export function satMag(s: Satellite, rangeKm: number, phase: number): number {
  const lit = (Math.sin(phase) + (Math.PI - phase) * Math.cos(phase)) / 1;
  return s.mag + 5 * Math.log10(rangeKm / 1000) - 2.5 * Math.log10(Math.max(1e-4, lit));
}
export function under(p: Vec3, s: Spin): { lat: number; lon: number } {
  const d = norm(p);
  return { lat: Math.asin(dot(d, s.pole)) / DEG, lon: Math.atan2(dot(d, cross(s.pole, s.prime)), dot(d, s.prime)) / DEG };
}

export interface Sight { alt: number; az: number; dir: Vec3; rangeKm: number; lit: number; sunAlt: number }
/** How a satellite looks from a place on Earth. */
export function sight(s: Satellite, lat: number, lon: number, ms: number, toSun = norm(scale(position('earth', ms), -1))): Sight {
  const sp = spin('earth', ms);
  const f = localFrame(sp, EARTH_KM, lat, lon);
  const p = satPosition(s, ms, equatorAxes(sp.pole));
  const d = sub(p, scale(f.offset, KM_PER_AU));
  return { ...altAz(f, d), dir: norm(d), rangeKm: len(d), lit: sunlit(p, toSun), sunAlt: Math.asin(dot(toSun, f.up)) / DEG };
}
export interface Pass {
  /** Above the horizon from rise to set; bright in a dark sky and 10 degrees up from start to end. */
  rise: number; start: number; end: number; set: number;
  top: number; topMs: number; from: number; to: number;
  /** It goes out in mid-sky, entering Earth's shadow. */
  fades: boolean;
}
const STEP = 20000;
/** The next time a satellite can be seen from a place, or null if not within `days`. */
export function nextPass(s: Satellite, lat: number, lon: number, from: number, days = 12): Pass | null {
  let toSun: Vec3 = [1, 0, 0];
  let sunAt = -Infinity;
  const look = (t: number) => {
    if (Math.abs(t - sunAt) > 600000) { toSun = norm(scale(position('earth', t), -1)); sunAt = t; }
    return sight(s, lat, lon, t, toSun);
  };
  const seen = (v: Sight) => v.alt > 10 && v.lit > 0.5 && v.sunAlt < -6;
  for (let t = from; t < from + days * DAY;) {
    const v = look(t);
    if (!seen(v)) {
      // Leap ahead in daylight or while it is far below the horizon.
      t += v.sunAlt > 4 ? 900000 : v.alt < -30 && s.group === 'near' ? 180000 : STEP;
      continue;
    }
    let start = t;
    while (seen(look(start - 5000)) && t - start < 1800000) start -= 5000;
    let end = t;
    let [top, topMs] = [v.alt, t];
    for (let w = look(end); seen(w) && end - t < 1800000; end += 5000, w = look(end)) if (w.alt > top) [top, topMs] = [w.alt, end];
    let [rise, set] = [start, end];
    while (look(rise).alt > 0 && start - rise < 1800000) rise -= 5000;
    while (look(set).alt > 0 && set - end < 1800000) set += 5000;
    // Too short or too low to be worth going out for.
    if (end - start >= 60000 && top >= 20) return { rise, start, end, set, top, topMs, from: look(start).az, to: look(end).az, fades: look(end).alt > 11 && look(end).lit < 0.6 };
    t = set + 60000;
  }
  return null;
}
