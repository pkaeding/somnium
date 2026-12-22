/** How big and what colour the Moon looks from the ground. */
import { position } from './ephemeris';
import { altAz, bodyFrame } from './observer';
import { nextMoonPhase, sunAltitude } from './search';
import { DEG, KM_PER_AU } from './units';
import { len, sub, type Vec3 } from './vec';
import { BODY } from '../data/bodies';

const MIN = 60000;
/** Width of a 6 mm hole-punch hole at 60 cm, in degrees: the classic way to check. */
export const PUNCH_DEG = (2 * Math.atan(3 / 600)) / DEG;

export interface MoonLook { alt: number; az: number; km: number; /** Degrees across. */ width: number }
/** Measured from where you stand, not from Earth's centre: that is what makes the high Moon the nearer one. */
export function moonLook(ms: number, lat: number, lon: number): MoonLook {
  const f = bodyFrame('earth', ms, lat, lon);
  const d = sub(position('moon', ms), f.origin);
  const km = len(d) * KM_PER_AU;
  return { ...altAz(f, d), km, width: (2 * Math.asin(BODY.moon.radiusKm / km)) / DEG };
}

/** How many times more air than straight up. Kasten & Young (1989). */
export function airmass(altDeg: number): number {
  const h = Math.max(0, altDeg);
  return 1 / (Math.sin(h * DEG) + 0.50572 * (h + 6.07995) ** -1.6364);
}
/** Share of red, green and blue light left after the extra air near the horizon, and typical clear-air losses in magnitudes. */
const LOSS: Vec3 = [0.09, 0.15, 0.25];
export function airTint(altDeg: number): Vec3 {
  const extra = airmass(altDeg) - 1;
  return LOSS.map((k) => 10 ** (-0.4 * k * extra)) as unknown as Vec3;
}

export interface MoonNight { /** Just risen, touching the horizon. */ low: number; /** Clear of the ground, in twilight. */ rise: number; /** Highest that night. */ high: number }
/** The next night when a full or nearly full Moon rises in twilight. Null close to the poles, where there may be none. */
export function moonriseNight(from: number, lat: number, lon: number): MoonNight | null {
  const alt = (t: number) => moonLook(t, lat, lon).alt;
  for (let full = nextMoonPhase(from, 180), i = 0; i < 13; i++, full = nextMoonPhase(full + 5 * 1440 * MIN, 180)) {
    let best: { t: number; miss: number } | null = null;
    for (let t = Math.max(from, full - 2160 * MIN), was = alt(t); t < full + 2160 * MIN; t += 10 * MIN) {
      const now = alt(t + 10 * MIN);
      if (was < 3 && now >= 3) {
        const sun = sunAltitude('earth', lat, lon, t);
        const miss = Math.abs(sun + 6);
        if (miss < 6 && (!best || miss < best.miss)) best = { t: t + (10 * MIN * (3 - was)) / (now - was), miss };
      }
      was = now;
    }
    if (!best) continue;
    const rise = best.t;
    let low = rise;
    while (alt(low) > 0.5 && rise - low < 180 * MIN) low -= MIN;
    let high = rise;
    while (alt(high + 5 * MIN) > alt(high)) high += 5 * MIN;
    return { low, rise, high };
  }
  return null;
}
