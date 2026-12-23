/** The sky on a day that matters to someone, and what has gone round since. */
import type { BodyId } from '../data/bodies';
import { moonPhase } from './motion';
import { DEG } from './units';
import { atLocalSolarHour, bodyAltAz, firstTime, sunAltitude } from './search';

const DAY = 864e5;
export const YEAR = 365.25;
export const EARLIEST = '1900-01-01';
export const dayText = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
/** Noon by the Sun at that longitude on a day written YYYY-MM-DD. Null if it is not a real day, or outside the range. */
export function noonOn(text: string, lon: number, today: number): number | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text), ms = m ? Date.parse(`${text}T00:00:00Z`) : NaN;
  if (!Number.isFinite(ms) || dayText(ms) !== text || text < EARLIEST || ms > today) return null;
  return ms + (12 - lon / 15) * 3600e3;
}
/** The first dark hour of that evening. In places and seasons with no dark, eleven at night. */
export function evening(noon: number, lat: number, lon: number): number {
  return firstTime(noon + 3 * 3600e3, 10 * 60e3, 9 * 3600e3, (t) => sunAltitude('earth', lat, lon, t) < -13) ?? atLocalSolarHour(noon, lon, 23);
}
export const weekday = (text: string): string => new Date(`${text}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });

export const EASY: readonly BodyId[] = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
/** Planets you could have seen, at that moment, by eye. */
export const planetsUp = (ms: number, lat: number, lon: number): BodyId[] => EASY.filter((p) => bodyAltAz('earth', p, lat, lon, ms).alt > 4);
export const moonUp = (ms: number, lat: number, lon: number): boolean => bodyAltAz('earth', 'moon', lat, lon, ms).alt > 0;
/** Where to look: the middle of the Moon and planets that are up, or toward the equator if none are. */
export function whereToLook(ms: number, lat: number, lon: number): { az: number; alt: number } {
  const up = [...planetsUp(ms, lat, lon), ...(moonUp(ms, lat, lon) ? ['moon' as const] : [])].map((id) => bodyAltAz('earth', id, lat, lon, ms));
  const [x, y] = up.reduce(([a, b], p) => [a + Math.cos(p.az * DEG), b + Math.sin(p.az * DEG)], [0, 0]);
  if (!up.length || Math.hypot(x, y) < 0.2) return { az: lat >= 0 ? 180 : 0, alt: 32 };
  return { az: (Math.atan2(y, x) / DEG + 360) % 360, alt: Math.min(50, Math.max(24, up.reduce((s, p) => s + p.alt, 0) / up.length)) };
}
export const moonName = (ms: number): string => moonPhase(ms).name;

/** Days for one trip round the Sun. */
export const PLANET_YEARS: readonly { id: BodyId; name: string; days: number }[] = [
  { id: 'mercury', name: 'Mercury', days: 87.969 }, { id: 'venus', name: 'Venus', days: 224.701 }, { id: 'mars', name: 'Mars', days: 686.98 }, { id: 'jupiter', name: 'Jupiter', days: 4332.59 }, { id: 'saturn', name: 'Saturn', days: 10759.22 },
];
export const ageIn = (days: number, year: number): number => days / year;
/** When the next whole number of that planet's years comes round. */
export function nextBirthday(birth: number, now: number, year: number): { ms: number; age: number } { const age = Math.floor((now - birth) / DAY / year + 1e-9) + 1; return { ms: birth + age * year * DAY, age }; }

/** Kilometres travelled: with Earth round the Sun, and with the Sun round the galaxy. */
export const EARTH_KMS = 29.78, SUN_KMS = 230;
export const travelled = (days: number, kms: number): number => days * 86400 * kms;
