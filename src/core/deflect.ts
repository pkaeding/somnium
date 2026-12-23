/** Nudging an asteroid long before it arrives. An invented rock, on a real kind of path, aimed at the middle of the Earth. Pure: no drawing. */
import { position } from './ephemeris';
import { GM_SUN, orbitFromState, orbitState, type Orbit } from './kepler';
import { KM_PER_AU } from './units';
import { add, addScaled, cross, dot, len, norm, scale, sub, type Vec3 } from './vec';

const DAY = 864e5, G = 6.6743e-11, GE = 398600.44;
export const EARTH_KM = 6378;
export const ARRIVE = Date.UTC(2050, 3, 10, 12);
/** Days before (-) or after arrival to a clock time. */
export const at = (days: number): number => ARRIVE + days * DAY;
const KMS = KM_PER_AU / 86400;
const meet = position('earth', ARRIVE), earthV = scale(sub(position('earth', ARRIVE + DAY), position('earth', ARRIVE - DAY)), 0.5);
/** Its speed past us before our own pull adds to it, km/s: along our path, outward, and up. */
const [T, R] = [norm(earthV), norm(meet)];
const N = norm(cross(R, T));
export const APPROACH: Vec3 = add(addScaled(scale(T, 2.5), R, 10), scale(N, 3));
export const SPEED = len(APPROACH);
export const rock: Orbit = orbitFromState(meet, addScaled(earthV, APPROACH, 1 / KMS), GM_SUN, 0);
/** The path after a push along the way it is going, `mms` millimetres a second, some days before arrival. */
export function pushed(years: number, mms: number): Orbit {
  const t = -years * 365.25, s = orbitState(rock, t);
  return orbitFromState(s.r, addScaled(s.v, norm(s.v), mms / 1e6 / KMS), GM_SUN, t);
}
/** How far apart the pushed and the unpushed rock are, km. */
export const gap = (o: Orbit, days: number): number => len(sub(orbitState(o, days).r, orbitState(rock, days).r)) * KM_PER_AU;
/** Where it would cross the plane through Earth's middle, if Earth did not pull, km. */
function aside(years: number, mms: number): Vec3 {
  const d = scale(sub(orbitState(pushed(years, mms), 0).r, meet), KM_PER_AU), u = norm(APPROACH);
  return addScaled(d, u, -dot(d, u));
}
const known = new Map<string, Vec3>();
/** Km to the side for each mm/s, for a push that long before. The effect simply scales. */
export function perPush(years: number): Vec3 { const k = years.toFixed(3); let v = known.get(k); if (!v) known.set(k, (v = scale(aside(years, 10), 0.1))); return v; }

export interface Craft { id: 'dart' | 'heavy' | 'tug'; name: string; /** kg. */ mass: number; /** Speed it strikes at, km/s; 0 if it only hovers. */ hit: number }
export const CRAFT: readonly Craft[] = [
  { id: 'dart', name: 'Hit it with a small craft, like DART', mass: 580, hit: 6.1 }, { id: 'heavy', name: 'Hit it with a big one', mass: 8000, hit: 10 }, { id: 'tug', name: 'Hover beside it, and let gravity tow', mass: 20000, hit: 0 },
];
/** The rubble blasted backward adds to the shove. Measured once, by DART. */
export const KICK = 3.6;
export const DENSITY = 2400;
export const massOf = (metres: number): number => (DENSITY * Math.PI * metres ** 3) / 6;
/** Change of speed from one craft, mm/s. For the tug, in one year. */
export const shove = (c: Craft, metres: number): number => (c.hit ? (KICK * c.mass * c.hit * 1e6) / massOf(metres) : ((G * c.mass) / metres ** 2) * 3.156e7 * 1000);
/** Energy of the blow against the rock's mass. Past about 1,000 J/kg a rock tends to shatter. */
export const blow = (c: Craft, metres: number): number => (0.5 * c.mass * (c.hit * 1000) ** 2) / massOf(metres);
export interface Result { /** Sideways shift, km. */ side: Vec3; /** Closest to Earth's middle, km. */ near: number; hits: boolean; mms: number }
/** Earth's own pull draws it in, so it has to miss by more than Earth's radius. */
export const closest = (b: number): number => { const k = GE / SPEED ** 2; return Math.sqrt(k * k + b * b) - k; };
export const NEEDED = Math.sqrt(EARTH_KM ** 2 + (2 * EARTH_KM * GE) / SPEED ** 2);
export function plan(c: Craft, count: number, metres: number, years: number): Result {
  let side: Vec3 = [0, 0, 0], mms = 0; const one = shove(c, metres) * count;
  if (c.hit) { side = scale(perPush(years), one); mms = one; }
  else { const n = 24, tow = Math.min(years, 10); for (let i = 0; i < n; i++) { const p = (one * tow) / n; mms += p; side = addScaled(side, perPush(years - ((i + 0.5) / n) * tow), p); } }
  const near = closest(len(side));
  return { side, near, hits: near < EARTH_KM, mms };
}
/** Shortest warning that would do, years, or null if twenty-five is not enough. */
export function warningNeeded(c: Craft, count: number, metres: number): number | null {
  for (let y = 0.25; y <= 25; y += 0.25) if (!plan(c, count, metres, y).hits) return y;
  return null;
}
/** The last stretch, bent by Earth: places in km from Earth's middle, with hours from closest. */
export function flyby(side: Vec3, hours = 14): { h: number; r: Vec3 }[] {
  const u = norm(APPROACH), R0 = SPEED * hours * 3600, out: { h: number; r: Vec3 }[] = [];
  let r = addScaled(side, u, -R0), v = scale(u, Math.sqrt(SPEED ** 2 + (2 * GE) / R0)), t = 0;
  for (let i = 0; i < 3000 && t < hours * 7200; i++) {
    out.push({ h: t / 3600 - hours, r }); const d = len(r); if (d < EARTH_KM) break;
    const dt = Math.min(600, (d / len(v)) * 0.03), a = (p: Vec3) => scale(p, -GE / len(p) ** 3), vh = addScaled(v, a(r), dt / 2);
    r = addScaled(r, vh, dt); v = addScaled(vh, a(r), dt / 2); t += dt;
  }
  return out;
}
/** The real test: a small moon, 160 m wide, going round a rock five times as wide. Hours for a lap. */
export const DART = { before: 11.921, after: 11.371, apart: 1.19, big: 0.765, small: 0.16, when: Date.UTC(2022, 8, 26, 23, 14) } as const;
