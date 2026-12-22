import type { Vec3 } from './vec';
import { dot, len, sub } from './vec';
import { kmToAu } from './units';
import { apparentMag, SUN_ABS_MAG } from './stars';
import { AU_PER_PC } from './units';

/** Brightness of a sunlit sphere as a magnitude, using a Lambert phase curve. `starAbsMag` defaults to the Sun. */
export function reflectedMag(
  eye: Vec3, body: Vec3, radiusKm: number, albedo: number, star: Vec3 = [0, 0, 0], starAbsMag = SUN_ABS_MAG,
): number {
  const toStar = sub(star, body);
  const toEye = sub(eye, body);
  const ds = len(toStar);
  const de = len(toEye);
  const c = Math.max(-1, Math.min(1, dot(toStar, toEye) / (ds * de)));
  const a = Math.acos(c);
  const phase = (Math.sin(a) + (Math.PI - a) * c) / Math.PI;
  const r = kmToAu(radiusKm);
  return apparentMag(starAbsMag, ds / AU_PER_PC) - 2.5 * Math.log10(Math.max(1e-12, phase) * albedo * (r / de) ** 2);
}

/**
 * Faintest star visible for a given Sun altitude (degrees), under Earth-like air.
 * `covered` is the eclipsed fraction of the Sun: totality looks like deep twilight.
 */
export function skyLimitMag(sunAlt: number, covered = 0, darkLimit = 6.5): number {
  const day = -3.5;
  const x = Math.min(1, Math.max(0, (sunAlt + 18) / 18));
  const lim = darkLimit + (day - darkLimit) * x ** 0.8;
  return covered > 0.97 ? Math.max(lim, day + (2.5 - day) * ((covered - 0.97) / 0.03)) : lim;
}
