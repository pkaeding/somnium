/** Our sky with something else in place of the Moon. */
import { BODY, type BodyId } from '../data/bodies';
import { DEG } from './units';
import { cross, dot, norm, scale, add, type Vec3 } from './vec';

export const MOON_KM = 384400;
/** Widest rings go, and where they start, in radii of the planet: Saturn's main rings. */
export const RINGS = [74500 / 58232, 140220 / 58232] as const;
export interface Swap { id: string; body: BodyId; /** Distance, against the real Moon's. */ far: number; name: string; note: string }
export const SWAPS: readonly Swap[] = [
  { id: 'moon', body: 'moon', far: 1, name: 'The Moon, as it is', note: 'The sky we know' },
  { id: 'near', body: 'moon', far: 0.25, name: 'The Moon, four times nearer', note: 'The young Moon really was this near, soon after it formed, though it was still partly molten then' },
  { id: 'mars', body: 'mars', far: 1, name: 'Mars', note: 'You could watch dust storms cross it by eye, and see the ice at its poles' },
  { id: 'neptune', body: 'neptune', far: 1, name: 'Neptune', note: 'A pale blue ball, three quarters as wide as your fist held out at arm’s length' },
  { id: 'saturn', body: 'saturn', far: 1, name: 'Saturn', note: 'From tip to tip the rings would span about a quarter of the way across the whole sky' },
  { id: 'jupiter', body: 'jupiter', far: 1, name: 'Jupiter', note: 'We would be its moon, not the other way round. Its radiation belts would soak us, and its pull would knead Earth until volcanoes broke out, as they do on Io' },
];
const km = (s: Swap) => MOON_KM * s.far;
/** Degrees across, seen from the middle of Earth. */
export const width = (s: Swap): number => (2 * Math.asin(BODY[s.body].radiusKm / km(s))) / DEG;
/** Light when full, against a full Moon. */
export const brightness = (s: Swap): number => ((BODY[s.body].albedo / BODY.moon.albedo) * (BODY[s.body].radiusKm / BODY.moon.radiusKm) ** 2) / s.far ** 2;
/** Pull that raises tides, against the Moon's. */
export const tide = (s: Swap): number => BODY[s.body].gm / BODY.moon.gm / s.far ** 3;
/** Days for the two to circle each other. */
export const month = (s: Swap): number => (2 * Math.PI * Math.sqrt(km(s) ** 3 / (BODY[s.body].gm + BODY.earth.gm))) / 86400;
/** Lit share of a globe, from the angle at it between us and the Sun. */
export const litShare = (angle: number): number => (1 + Math.cos(angle)) / 2;
/** Faintest star that would show under this much moonlight, by a rough rule: a full Moon hides all but magnitude 3.7. */
export const faintest = (light: number): number => 6.5 - 2 * Math.log10(1 + 25 * light);

/** Highest point of the rings in the sky, degrees above the horizon: the inner and outer edges. Null if never up. */
export function ringHeight(lat: number, radius: number): number | null {
  // The highest part is due south (or north), in the plane of the equator.
  const a = Math.abs(lat) * DEG, h = Math.atan2(radius * Math.cos(a) - 1, radius * Math.sin(a)) / DEG;
  return h > 0 ? h : null;
}
/** Farthest from the equator that any of the rings can be seen. */
export const RING_LIMIT = Math.acos(1 / RINGS[1]) / DEG;

/** A made-up second moon on a smaller circle in the plane of the first, `t` days along. */
export const SECOND = { far: 0.55, size: 0.6 };
export function second(moon: Vec3, pole: Vec3, days: number): Vec3 {
  const out = norm(moon), n = norm(pole), r = Math.sqrt(dot(moon, moon)) * SECOND.far, flat = norm(add(out, scale(n, -dot(out, n)))), side = cross(n, flat);
  const a = ((days / (27.32 * SECOND.far ** 1.5)) % 1) * 2 * Math.PI + 0.45;
  return add(scale(flat, r * Math.cos(a)), scale(side, r * Math.sin(a)));
}
