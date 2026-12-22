/** Finding moments: when does the Sun set here, when is the Moon full, when is Earth up from Mars. */
import * as A from 'astronomy-engine';
import type { BodyId } from '../data/bodies';
import { nextLunarEclipse, nextSolarEclipse } from './eclipse';
import { position, spin } from './ephemeris';
import { bodyFrame, altAz } from './observer';
import { DEG } from './units';
import { cross, dot, norm, scale, sub, type Vec3 } from './vec';

const DAY = 86400000;

export function bodyAltAz(from: BodyId, target: BodyId, lat: number, lon: number, ms: number): { alt: number; az: number } {
  const f = bodyFrame(from, ms, lat, lon);
  return altAz(f, sub(position(target, ms), f.origin));
}

/** First time at or after `ms` that `test` is true, scanning in steps then refining to a minute. Null if never. */
export function firstTime(ms: number, stepMs: number, maxMs: number, test: (t: number) => boolean): number | null {
  if (test(ms)) return ms;
  for (let t = ms + stepMs; t <= ms + maxMs; t += stepMs) {
    if (!test(t)) continue;
    let lo = t - stepMs;
    let hi = t;
    while (hi - lo > 60000) {
      const mid = (lo + hi) / 2;
      if (test(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  return null;
}

/** Point on a body directly under another body. */
export function subPoint(on: BodyId, under: BodyId, ms: number): { lat: number; lon: number } {
  const s = spin(on, ms);
  const d: Vec3 = norm(sub(position(under, ms), position(on, ms)));
  const east = cross(s.pole, s.prime);
  return { lat: Math.asin(dot(d, s.pole)) / DEG, lon: Math.atan2(dot(d, east), dot(d, s.prime)) / DEG };
}

/** UTC ms for a mean solar time (hours) at a longitude on the UTC date of `ms`. */
export function atLocalSolarHour(ms: number, lonDeg: number, hour: number): number {
  // Work on the local calendar date so sliding the hour never flips the day.
  const local = ms + (lonDeg / 15) * 3600e3;
  return Math.floor(local / DAY) * DAY + hour * 3600e3 - (lonDeg / 15) * 3600e3;
}
export function localSolarHour(ms: number, lonDeg: number): number {
  const h = (ms / 3600e3 + lonDeg / 15) % 24;
  return h < 0 ? h + 24 : h;
}

export const nextMoonPhase = (ms: number, angle: number): number => A.SearchMoonPhase(angle, new Date(ms), 40)!.date.getTime();

/** The next new or full moon that does NOT produce an eclipse. */
export function nextMissedEclipse(ms: number, type: 'solar' | 'lunar'): number {
  const next = type === 'solar' ? nextSolarEclipse : nextLunarEclipse;
  for (let t = ms; ;) {
    const p = nextMoonPhase(t, type === 'solar' ? 0 : 180);
    if (Math.abs(next(p - 2 * DAY).peak - p) > DAY) return p;
    t = p + 5 * DAY;
  }
}
/** Direction of the Sun is world origin. Convenience for scenes. */
export const sunAltitude = (body: BodyId, lat: number, lon: number, ms: number): number => {
  const f = bodyFrame(body, ms, lat, lon);
  return altAz(f, scale(f.origin, -1)).alt;
};
