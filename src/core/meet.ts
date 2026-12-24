/** When Jupiter and Saturn meet in our sky. Pure: no drawing. */
import type { BodyId } from '../data/bodies';
import { position } from './ephemeris';
import { dot, dist, norm, sub, type Vec3 } from './vec';
export const DAY = 86400000;
export const seen = (id: BodyId, ms: number): Vec3 => norm(sub(position(id, ms), position('earth', ms)));
/** Degrees between them as we see them. */
export const apart = (ms: number): number => (Math.acos(Math.min(1, dot(seen('jupiter', ms), seen('saturn', ms)))) * 180) / Math.PI;
/** Real gap between them, in Earth's distances from the Sun. */
export const gap = (ms: number): number => dist(position('jupiter', ms), position('saturn', ms));
/** Every meeting, nearer than two degrees, in this many days either side. */
export function meetings(ms: number, days: number): { ms: number; apart: number }[] {
  const out: { ms: number; apart: number }[] = []; let a = apart(ms - days * DAY), b = apart(ms - (days - 2) * DAY);
  for (let d = -days + 4; d <= days; d += 2) { const c = apart(ms + d * DAY); if (b < a && b <= c && b < 2) { let lo = ms + (d - 4) * DAY, hi = ms + d * DAY; for (let i = 0; i < 40; i++) { const x = lo + (hi - lo) / 3, y = hi - (hi - lo) / 3; if (apart(x) < apart(y)) hi = y; else lo = x; } out.push({ ms: (lo + hi) / 2, apart: apart((lo + hi) / 2) }); } a = b; b = c; }
  return out;
}
/** Midnight UTC of a day; year 0 is 1 BC. */
export const on = (year: number, month: number, day: number): number => { const d = new Date(0); d.setUTCFullYear(year, month - 1, day); return d.getTime(); };
export const MEETINGS = [
  { id: '2020', label: '2020: the closest for 400 years', ms: on(2020, 12, 21) }, { id: 'bc', label: '7 BC: three times in one year', ms: on(-6, 9, 15) },
  { id: '1623', label: '1623: closer, but nobody noticed', ms: on(1623, 7, 16) }, { id: '2040', label: '2040: the next one', ms: on(2040, 11, 2) },
] as const;
