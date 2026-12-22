/** Finding figures in other peoples' skies, and a good hour to see them. */
import type { Pattern } from '../data/cultures';
import { raDecToWorld } from './frames';
import { altAz, bodyFrame } from './observer';
import { atLocalSolarHour, sunAltitude } from './search';
import { starPos, type StarCatalog } from './stars';
import { add, angle, norm, type Vec3 } from './vec';

export interface Figure { own: string; english: string; lines: number[][] }

export const members = (f: Figure): number[] => [...new Set(f.lines.flat())];
/** Middle of a figure on the sky, from the Sun. */
export const middle = (c: StarCatalog, f: Figure): Vec3 => norm(members(f).reduce<Vec3>((s, i) => add(s, norm(starPos(c, i))), [0, 0, 0]));
export const patternMiddle = (p: Pattern): Vec3 => norm(p.stars.reduce<Vec3>((s, [ra, dec]) => add(s, raDecToWorld(ra, dec)), [0, 0, 0]));
/** Figures that use any of the pattern's stars, most first. */
export function sharing(c: StarCatalog, figures: readonly Figure[], p: Pattern): number[] {
  const at = p.stars.map(([ra, dec]) => raDecToWorld(ra, dec));
  return figures.map((f, i) => ({ i, n: at.filter((d) => members(f).some((s) => angle(norm(starPos(c, s)), d) < 5e-4)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).map((x) => x.i);
}
/** Evening, `hour` by the Sun, on the night of the year when something stands best: dark, and near `want` degrees up. */
export function bestNight(year: number, lat: number, lon: number, dir: Vec3, hour = 21.5, want = 50): { ms: number; alt: number; az: number } {
  let best = { ms: 0, alt: -90, az: 0 }, score = Infinity;
  for (let d = 0; d < 365; d += 4) {
    const ms = atLocalSolarHour(Date.UTC(year, 0, 1, 12) + d * 86400000, lon, hour);
    if (sunAltitude('earth', lat, lon, ms) > -14) continue;
    const p = altAz(bodyFrame('earth', ms, lat, lon), dir), s = Math.abs(p.alt - want);
    if (s < score) { score = s; best = { ms, alt: p.alt, az: p.az }; }
  }
  return best;
}
export const nameOf = (f: Figure): string => (f.own && f.own !== f.english ? `${f.own}, ${f.english}` : f.english || f.own);
