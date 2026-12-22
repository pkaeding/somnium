/** The sky of somebody living on the Moon. */
import { BODY } from '../data/bodies';
import { nextLunarEclipse } from './eclipse';
import { position } from './ephemeris';
import { bodyAltAz, firstTime, sunAltitude } from './search';
import { DEG, KM_PER_AU } from './units';
import { angle, len, scale, sub } from './vec';

const HOUR = 3600e3, DAY = 24 * HOUR;
export interface Home { id: string; name: string; lat: number; lon: number }
export const HOMES: readonly Home[] = [
  { id: 'near', name: 'Near side, where Chang’e 3 landed', lat: 44.12, lon: -19.51 },
  { id: 'edge', name: 'The edge', lat: 0, lon: 90 },
  { id: 'far', name: 'Far side', lat: 0, lon: 180 },
];

export const earthAt = (h: Home, ms: number): { alt: number; az: number } => bodyAltAz('moon', 'earth', h.lat, h.lon, ms);
export const sunUp = (h: Home, ms: number): number => sunAltitude('moon', h.lat, h.lon, ms);
/** Share of Earth's face that is lit, seen from the Moon, and whether it is growing. */
export function earthPhase(ms: number): { lit: number; growing: boolean } {
  const at = (t: number) => { const e = position('earth', t); return (1 + Math.cos(angle(sub(position('moon', t), e), scale(e, -1)))) / 2; };
  return { lit: at(ms), growing: at(ms + HOUR) > at(ms) };
}
export function phaseName(p: { lit: number; growing: boolean }): string {
  if (p.lit > 0.98) return 'Full Earth';
  if (p.lit < 0.02) return 'New Earth';
  if (Math.abs(p.lit - 0.5) < 0.06) return 'Half Earth';
  return `${p.growing ? 'Growing' : 'Shrinking'} ${p.lit > 0.5 ? 'Earth' : 'crescent Earth'}`;
}
/** How many times wider Earth looks from the Moon than the Moon looks from Earth. The distance is the same both ways. */
export const WIDER = BODY.earth.radiusKm / BODY.moon.radiusKm;
export const earthWidth = (ms: number): number => (2 * Math.asin(BODY.earth.radiusKm / KM_PER_AU / len(sub(position('earth', ms), position('moon', ms))))) / DEG;

/** How far Earth wanders in a month: the lowest and highest it stands, degrees. */
export function wander(h: Home, ms: number): { low: number; high: number } {
  let [low, high] = [90, -90];
  for (let t = ms; t < ms + 27.4 * DAY; t += 6 * HOUR) { const a = earthAt(h, t).alt; low = Math.min(low, a); high = Math.max(high, a); }
  return { low, high };
}
/** The Sun's next rising or setting. */
export function nextTurn(h: Home, ms: number): { ms: number; rises: boolean } {
  const day = sunUp(h, ms) > 0;
  return { ms: firstTime(ms, 6 * HOUR, 40 * DAY, (t) => sunUp(h, t) > 0 !== day)!, rises: !day };
}
export function sunrise(h: Home, ms: number): number {
  const a = nextTurn(h, ms);
  return a.rises ? a.ms : nextTurn(h, a.ms + 60e3).ms;
}
/** The next moment of deep night with a nearly full Earth, or just deep night where Earth never shows. */
export const goodNight = (h: Home, ms: number): number =>
  firstTime(ms, 3 * HOUR, 60 * DAY, (t) => sunUp(h, t) < -20 && (h.id === 'far' || (earthPhase(t).lit > 0.7 && earthAt(h, t).alt > (h.id === 'edge' ? 1 : 10)))) ?? ms;
/** The latest sunrise at or before a time. */
export function lastSunrise(h: Home, ms: number): number {
  let t = sunrise(h, ms - 31 * DAY);
  for (let n = sunrise(h, t + DAY); n <= ms; n = sunrise(h, t + DAY)) t = n;
  return t;
}
/** The next time Earth hides the whole Sun from the Moon: a total eclipse of the Moon to us. */
export function nextCover(ms: number): number {
  let e = nextLunarEclipse(ms);
  while (e.kind !== 'total') e = nextLunarEclipse(e.peak + 10 * DAY);
  return e.peak;
}
