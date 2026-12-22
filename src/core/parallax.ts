/** Measuring a star's distance from the way it sways as Earth goes round the Sun. */
import { position } from './ephemeris';
import { AU_PER_PC, DEG, LY_PER_PC } from './units';
import { norm, scale, sub, type Vec3 } from './vec';

const DAY = 86400000;
/** The angle astronomers quote, in arcseconds: how far the star swings to one side of the middle. */
export const parallaxArcsec = (pc: number): number => 3600 * Math.atan(1 / (pc * AU_PER_PC)) / DEG;
/** The rule that defines the parsec: distance is one over the angle. */
export const lyFromParallax = (arcsec: number): number => LY_PER_PC / arcsec;
/** How far off a coin (24 mm) looks that wide, in km. */
export const coinKm = (arcsec: number): number => 24e-6 / Math.tan((arcsec / 3600) * DEG);

/** Which way a star lies from Earth, with Earth's orbit drawn `sway` times too wide. */
export const swayed = (starPc: Vec3, ms: number, sway: number): Vec3 => norm(sub(starPc, scale(position('earth', ms), sway / AU_PER_PC)));
/** The loop a star traces over a year. n+1 directions. */
export const swayLoop = (starPc: Vec3, ms: number, sway: number, n = 72): Vec3[] =>
  Array.from({ length: n + 1 }, (_, i) => swayed(starPc, ms + (i / n) * 365.25 * DAY, sway));
/** When Earth stands farthest to the side of the line to a star, soon after `ms`. Half a year later it is on the other side. */
export function widestDay(starDir: Vec3, ms: number): number {
  let best = ms;
  let low = Infinity;
  for (let d = 0; d < 183; d++) {
    const e = norm(position('earth', ms + d * DAY));
    const along = Math.abs(e[0] * starDir[0] + e[1] * starDir[1] + e[2] * starDir[2]);
    if (along < low) { low = along; best = ms + d * DAY; }
  }
  return best;
}
