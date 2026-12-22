import { j2000Days } from './clock';
import { relativeState } from './ephemeris';
import { worldToRaDec } from './frames';
import type { Orbit } from './kepler';
import { orbitFromElements, orbitStateE, trueToEccentric } from './kepler';
import { DEG, KM_S_PER_AU_DAY } from './units';
import type { Vec3 } from './vec';
import { dist, len, norm, scale, sub } from './vec';

/** 109P/Swift-Tuttle, the comet that sheds the Perseids. JPL small-body elements, J2000 ecliptic. */
export const SWIFT_TUTTLE: Orbit = orbitFromElements({
  a: 0.95951616 / (1 - 0.96322565), e: 0.96322565,
  i: 113.45382 * DEG, node: 139.38119 * DEG, peri: 152.98217 * DEG,
  M0: 0, epoch: j2000Days(Date.UTC(1992, 11, 12, 7, 46)),
});
const PERI = 152.98217 * DEG;

/** Where the comet's orbit comes down through the ecliptic, next to Earth's orbit. */
export const streamNode = orbitStateE(SWIFT_TUTTLE, trueToEccentric(Math.PI - PERI, SWIFT_TUTTLE.e));

/** Time Earth passes closest to the stream's node in a given year. */
export function perseidPeak(year: number): number {
  let lo = Date.UTC(year, 6, 1);
  let hi = Date.UTC(year, 8, 20);
  const f = (t: number) => dist(relativeState('earth', t).r, streamNode.r);
  while (hi - lo > 60000) {
    const a = lo + (hi - lo) / 3;
    const b = hi - (hi - lo) / 3;
    if (f(a) < f(b)) hi = b;
    else lo = a;
  }
  return (lo + hi) / 2;
}

/** The apparent source of the meteors: the direction Earth meets them from. */
export function perseidRadiant(ms: number): { dir: Vec3; ra: number; dec: number; speedKmS: number } {
  const rel = sub(streamNode.v, relativeState('earth', ms).v);
  const dir = norm(scale(rel, -1));
  return { dir, ...worldToRaDec(dir), speedKmS: len(rel) * KM_S_PER_AU_DAY };
}

/**
 * Meteors per hour under a perfect sky with the radiant overhead. Rises and falls
 * exponentially about the peak at the observed rate: a broad base plus a sharp core.
 */
export function perseidZhr(ms: number): number {
  const year = new Date(ms).getUTCFullYear();
  const d = Math.abs(ms - perseidPeak(year)) / 86400000;
  return 77 * Math.exp(-d * 0.8) + 23 * Math.exp(-d * 0.18);
}
