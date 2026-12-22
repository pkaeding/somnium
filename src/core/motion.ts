/** Slow and cyclic motions: phases, seasons, planetary loops, precession, and the age of starlight. */
import * as A from 'astronomy-engine';
import type { BodyId } from '../data/bodies';
import { position, type Spin } from './ephemeris';
import { eqjToWorld } from './frames';
import { firstTime } from './search';
import { apparentMag, hasDistance, NAKED_EYE_LIMIT, starDistPc, starPos, type NamedStar, type StarCatalog } from './stars';
import { DEG, LY_PER_PC } from './units';
import { angle, cross, dot, norm, rotateAbout, scale, sub, type Vec3 } from './vec';

const DAY = 86400000;

// ---- the Moon ----

/** `elongation` is how far round from the Sun the Moon is, 0-360 degrees; `lit` is the sunlit share of the face we see. */
export function moonPhase(ms: number): { elongation: number; lit: number; name: string } {
  const elongation = A.MoonPhase(new Date(ms));
  const m = position('moon', ms);
  const lit = (1 + Math.cos(angle(scale(m, -1), sub(position('earth', ms), m)))) / 2;
  return { elongation, lit, name: phaseName(elongation) };
}
export const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'] as const;
export function phaseName(elongation: number): string {
  // The four named moments get about a day each; the rest of the month belongs to the stages between.
  const near = Math.round(elongation / 90);
  if (Math.abs(elongation - near * 90) < 6.5) return PHASES[(near % 4) * 2]!;
  return PHASES[Math.floor(elongation / 90) * 2 + 1]!;
}
export const lastNewMoon = (ms: number): number => A.SearchMoonPhase(0, new Date(ms), -35)!.date.getTime();

// ---- seasons ----

/** The same spin with the axis leaned to a different angle, still toward the same point of the sky. */
export function tiltSpin(s: Spin, tiltDeg: number): Spin {
  const hinge = norm(cross([0, 1, 0], s.pole));
  const a = tiltDeg * DEG - angle([0, 1, 0], s.pole);
  return { pole: rotateAbout(s.pole, hinge, a), prime: rotateAbout(s.prime, hinge, a) };
}
/** Latitude where the Sun is overhead, in degrees. */
export const sunDeclination = (ms: number, pole: Vec3): number => Math.asin(dot(norm(scale(position('earth', ms), -1)), pole)) / DEG;
/** Hours from sunrise to sunset. The usual almanac rule: the Sun's upper edge on the horizon, with the air's bending. */
export function dayLength(latDeg: number, declDeg: number, horizonDeg = -0.833): number {
  const [p, d] = [latDeg * DEG, declDeg * DEG];
  const c = (Math.sin(horizonDeg * DEG) - Math.sin(p) * Math.sin(d)) / (Math.cos(p) * Math.cos(d));
  return (Math.acos(Math.max(-1, Math.min(1, c))) / DEG) * (2 / 15);
}
export const noonSunHeight = (latDeg: number, declDeg: number): number => 90 - Math.abs(latDeg - declDeg);
export function seasonDates(year: number): { name: string; ms: number }[] {
  const s = A.Seasons(year);
  return [
    { name: 'March equinox', ms: s.mar_equinox.date.getTime() }, { name: 'June solstice', ms: s.jun_solstice.date.getTime() },
    { name: 'September equinox', ms: s.sep_equinox.date.getTime() }, { name: 'December solstice', ms: s.dec_solstice.date.getTime() },
  ];
}

// ---- retrograde ----

/** Direction from Earth, not unit length. */
export const fromEarth = (id: BodyId, ms: number): Vec3 => sub(position(id, ms), position('earth', ms));
const eclipticLon = (v: Vec3): number => Math.atan2(-v[2], v[0]) / DEG;
/** How fast a planet moves along the zodiac, degrees a day. Negative is backwards (westward). */
export function zodiacSpeed(id: BodyId, ms: number): number {
  const d = eclipticLon(fromEarth(id, ms + DAY / 2)) - eclipticLon(fromEarth(id, ms - DAY / 2));
  return ((d + 540) % 360) - 180;
}
/** When Earth next passes between the Sun and an outer planet. */
export const nextOpposition = (ms: number): number => A.SearchRelativeLongitude(A.Body.Mars, 0, new Date(ms)).date.getTime();
/** The days either side of an opposition when Mars turns round. */
export function marsStations(opposition: number): { start: number; end: number } {
  const forward = (t: number) => zodiacSpeed('mars', t) > 0;
  return {
    start: -firstTime(-opposition, DAY, 80 * DAY, (t) => forward(-t))!,
    end: firstTime(opposition, DAY, 80 * DAY, forward)!,
  };
}

// ---- precession ----

// Vondrak, Capitaine & Wallace 2011 (A&A 534, A22): pole of the equator, good for 200,000 years.
// Period in centuries, then cosine terms for X and Y, then sine terms for X and Y, in arcseconds.
const POLE_WAVES = [
  [256.75, -819.940624, 75004.344875, 81491.287984, 1558.515853], [708.15, -8444.676815, 624.033993, 787.163481, 7774.939698],
  [274.2, 2600.009459, 1251.136893, 1251.296102, -2219.534038], [241.45, 2755.17563, -1102.212834, -1257.950837, -2523.969396],
  [2309, -167.659835, -2660.66498, -2966.79973, 247.850422], [492.2, 871.855056, 699.291817, 639.744522, -846.485643],
  [396.1, 44.769698, 153.16722, 131.600209, -1393.124055], [288.9, -512.313065, -950.865637, -445.040117, 368.526116],
  [231.1, -819.415595, 499.754645, 584.522874, 749.045012], [1610, -538.071099, -145.18821, -89.756563, 444.704518],
  [620, -189.793622, 558.116553, 524.429630, 235.934465], [157.87, -402.922932, -23.923029, -13.549067, 374.049623],
  [220.3, 179.516345, -165.405086, -210.157124, -171.33018], [1200, -9.814756, 9.344131, -44.919798, -22.899655],
] as const;
const POLE_X = [5453.282155, 0.4252841, -0.00037173, -0.000000152];
const POLE_Y = [-73750.93035, -0.7675452, -0.00018725, 0.000000231];
/** Where Earth's north pole points in a given (astronomical) year. World direction. */
export function polePointing(year: number): Vec3 {
  const t = (year - 2000) / 100;
  let x = POLE_X.reduce((s, c, i) => s + c * t ** i, 0);
  let y = POLE_Y.reduce((s, c, i) => s + c * t ** i, 0);
  for (const [period, xc, yc, xs, ys] of POLE_WAVES) {
    const a = (2 * Math.PI * t) / period;
    x += Math.cos(a) * xc + Math.sin(a) * xs;
    y += Math.cos(a) * yc + Math.sin(a) * ys;
  }
  const as = DEG / 3600;
  return eqjToWorld([x * as, y * as, Math.sqrt(1 - (x * as) ** 2 - (y * as) ** 2)]);
}
/** A spin with its axis moved to a new pole by the shortest turn. */
export function repole(s: Spin, pole: Vec3): Spin {
  const axis = norm(cross(s.pole, pole));
  return { pole, prime: rotateAbout(s.prime, axis, angle(s.pole, pole)) };
}
/** Astronomers count a year 0; calendars do not. */
export const formatYear = (y: number): string => (y > 0 ? (y < 1000 ? `AD ${Math.round(y)}` : `${Math.round(y)}`) : `${Math.round(1 - y)} BC`);

// ---- light travel time ----

export interface LightMatch { star: NamedStar; ly: number }
/** Named naked-eye stars whose light set out about `years` ago, brightest first. If none did, just the nearest miss. */
export function starsAtLightAge(c: StarCatalog, named: readonly NamedStar[], years: number, slack = Math.max(1, years * 0.03)): { exact: boolean; stars: LightMatch[] } {
  const all = named.filter((s) => hasDistance(c, s.index)).map((star) => ({ star, ly: starDistPc(c, star.index) * LY_PER_PC }))
    .filter(({ star, ly }) => apparentMag(c.absMag[star.index]!, ly / LY_PER_PC) <= NAKED_EYE_LIMIT);
  const miss = (m: LightMatch) => Math.abs(m.ly - years);
  const hits = all.filter((m) => miss(m) <= slack);
  // The catalogue is sorted by brightness, so a lower index is a brighter star.
  hits.sort((a, b) => a.star.index - b.star.index);
  // Same age and same spot on the sky means a double star listed twice. Keep the brighter half.
  const twin = (a: LightMatch, b: LightMatch) => angle(starPos(c, a.star.index), starPos(c, b.star.index)) < 0.2 * DEG;
  if (hits.length) return { exact: true, stars: hits.filter((m, i) => !hits.slice(0, i).some((x) => twin(x, m))) };
  return { exact: false, stars: [all.reduce((a, b) => (miss(b) < miss(a) ? b : a))] };
}
