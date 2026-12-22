/** Old ways to measure the universe, each using the answer before. Angles in degrees, distances in km. */
import { BODY } from '../data/bodies';
import { position } from './ephemeris';
import { bodyFrame } from './observer';
import { atLocalSolarHour, firstTime, sunAltitude } from './search';
import { DEG, KM_PER_AU, LIGHT_AU_PER_DAY } from './units';
import { add, addScaled, angle, dist, dot, len, norm, scale, sub, type Vec3 } from './vec';

export interface Spot { name: string; lat: number; lon: number }
/** Eratosthenes' well, where the Sun stood overhead at midsummer. */
export const SYENE: Spot = { name: 'Syene', lat: 24.09, lon: 32.9 };
export const BERLIN: Spot = { name: 'Berlin', lat: 52.52, lon: 13.4 };
export const CAPE: Spot = { name: 'Cape Town', lat: -33.93, lon: 18.42 };
export const VARDO: Spot = { name: 'Vardø, Norway', lat: 70.37, lon: 31.1 };
export const TAHITI: Spot = { name: 'Tahiti', lat: -17.5, lon: -149.5 };
/** Middle of the transit of Venus that Cook sailed to Tahiti for. */
export const TRANSIT = Date.UTC(1769, 5, 3, 22, 25);

/** Kilometres walked north for each degree. Surveyors measure this with chains; nobody has to know the size of Earth. */
const WALK = 111.1;
/** Noon shadows at midsummer: how far from overhead the Sun is at Syene and at a stick farther north. */
export function shadows(year: number, lat: number): { ms: number; well: number; stick: number; walk: number; round: number } {
  const ms = atLocalSolarHour(Date.UTC(year, 5, 21, 10), SYENE.lon, 12);
  const well = 90 - sunAltitude('earth', SYENE.lat, SYENE.lon, ms), stick = 90 - sunAltitude('earth', lat, SYENE.lon, ms);
  const walk = (lat - SYENE.lat) * WALK, sameSide = stick - well;
  return { ms, well, stick, walk, round: (walk * 360) / sameSide };
}
/** How high the Sun would be if the ground were flat and the Sun near. */
export const flatSun = (walk: number, stick: number): number => walk / Math.tan(stick * DEG);

const eye = (s: Spot, ms: number): Vec3 => bodyFrame('earth', ms, s.lat, s.lon).origin;
/** Where something appears from a place, as a unit direction. */
export const sight = (s: Spot, body: 'moon' | 'venus' | 'sun', ms: number): Vec3 => norm(sub(position(body, ms), eye(s, ms)));

/** A night when both cities have the Moon well up in the dark. */
export function moonNight(ms: number): number {
  return firstTime(ms, 1800e3, 60 * 86400e3, (t) => [BERLIN, CAPE].every((s) => sunAltitude('earth', s.lat, s.lon, t) < -10 && bodyFrameAlt(s, t) > 25)) ?? ms;
}
const bodyFrameAlt = (s: Spot, ms: number): number => Math.asin(dot(sight(s, 'moon', ms), bodyFrame('earth', ms, s.lat, s.lon).up)) / DEG;
/** The Moon's distance from Berlin, from nothing but the two directions and the line between the cities. */
export function moonDistance(ms: number): { shift: number; base: number; km: number; truth: number } {
  const [a, b] = [eye(BERLIN, ms), eye(CAPE, ms)], base = dist(a, b) * KM_PER_AU;
  const [da, db] = [sight(BERLIN, 'moon', ms), sight(CAPE, 'moon', ms)], shift = angle(da, db);
  const atB = angle(db, norm(sub(a, b)));
  return { shift: shift / DEG, base, km: (base * Math.sin(atB)) / Math.sin(shift), truth: len(sub(position('moon', ms), a)) * KM_PER_AU };
}

/** Venus on the Sun's face, in Sun radii from its middle: x toward celestial east, y toward north. */
export function onSun(s: Spot, ms: number): [number, number] {
  const sun = sight(s, 'sun', ms), v = sight(s, 'venus', ms), radius = Math.asin(BODY.sun.radiusKm / KM_PER_AU / len(sub(position('sun', ms), eye(s, ms))));
  const north0: Vec3 = bodyFrame('earth', ms, 90, 0).up, north = norm(addScaled(north0, sun, -dot(north0, sun)));
  const east: Vec3 = [north[1] * sun[2] - north[2] * sun[1], north[2] * sun[0] - north[0] * sun[2], north[0] * sun[1] - north[1] * sun[0]];
  const d = sub(v, sun);
  return [dot(d, east) / radius, dot(d, north) / radius];
}
/**
 * The Sun's distance from the 1769 transit. Kepler gave the shape of the solar system but not its size:
 * Venus was 0.285 of the way to the Sun. The gap between the two views fixes the size.
 */
export function sunDistance(ms: number): { gap: number; base: number; km: number; share: number } {
  const [a, b] = [eye(VARDO, ms), eye(TAHITI, ms)], earth = position('earth', ms), toSun = norm(scale(earth, -1));
  const share = dist(position('venus', ms), earth) / len(earth);
  const across = sub(b, a), flat = addScaled(across, toSun, -dot(across, toSun)), base = len(flat) * KM_PER_AU;
  const da = sub(sight(VARDO, 'venus', ms), sight(VARDO, 'sun', ms)), db = sub(sight(TAHITI, 'venus', ms), sight(TAHITI, 'sun', ms));
  const gap = len(sub(da, db));
  return { gap: (gap / DEG) * 3600, base, share, km: (base * (1 / share - 1)) / gap };
}
export const sunTruth = (ms: number): number => len(position('earth', ms)) * KM_PER_AU;

/** How far Jupiter is from Earth, AU, and how late its moon Io's eclipses run against the nearest approach, minutes. */
export const jupiterGap = (ms: number): number => dist(position('jupiter', ms), position('earth', ms));
export const late = (ms: number, from: number): number => ((jupiterGap(ms) - jupiterGap(from)) / LIGHT_AU_PER_DAY) * 1440;
/** The next time Jupiter is nearest. */
export function nearest(ms: number): number {
  let best = ms;
  for (let d = 0; d < 400; d++) { const t = ms + d * 86400e3; if (jupiterGap(t) < jupiterGap(best)) best = t; }
  return best;
}
export const toward = (s: Spot, ms: number, km: number): Vec3 => { const f = bodyFrame('earth', ms, s.lat, s.lon); return add(f.origin, scale(f.up, km / KM_PER_AU)); };
