/** Finding planets nobody can see: the dip when one crosses its star, and the wobble it gives the star. */
import { DEG } from './units';

export interface World {
  id: string; name: string; star: string;
  /** Days, AU, Earth radii, Earth masses, degrees (90 is edge-on). */
  period: number; a: number; radius: number; mass: number; tilt: number;
  /** The star: solar radii, solar masses, kelvin. */
  sr: number; sm: number; kelvin: number;
  crosses: boolean; note: string;
}
const SUN_IN_EARTHS = 109.076, SUN_MASS = 332946, AU_IN_SUNS = 215.032, YEAR = 365.25;

/** NASA Exoplanet Archive, composite table, read on 22 December 2026. The last two are our own. */
export const WORLDS: readonly World[] = [
  { id: 'hd209458', name: 'HD 209458 b', star: 'HD 209458', period: 3.52474859, a: 0.04707, radius: 15.58, mass: 232, tilt: 86.71, sr: 1.19, sm: 1.23, kelvin: 6091, crosses: true, note: 'The first planet ever seen crossing another star, in 1999. It is bigger than Jupiter and its year lasts three and a half days' },
  { id: '51peg', name: '51 Pegasi b', star: '51 Pegasi', period: 4.230797, a: 0.052, radius: 14.1, mass: 193.9, tilt: 49.8, sr: 1.19, sm: 1.07, kelvin: 5761, crosses: false, note: 'The first planet found around a star like the Sun, in 1995, by its wobble. It passes above and below its star as we see it, so there is no dip. Its size here is an estimate' },
  { id: 'trappist', name: 'TRAPPIST-1 e', star: 'TRAPPIST-1', period: 6.101013, a: 0.02925, radius: 0.92, mass: 0.692, tilt: 89.793, sr: 0.1192, sm: 0.0898, kelvin: 2566, crosses: true, note: 'A world a little smaller than Earth. Its star is hardly bigger than Jupiter, so even a small planet hides a good share of it' },
  { id: 'kepler10', name: 'Kepler-10 b', star: 'Kepler-10', period: 0.8374907, a: 0.01685, radius: 1.47, mass: 3.24, tilt: 84.8, sr: 1.065, sm: 0.91, kelvin: 5708, crosses: true, note: 'A rocky world that goes round in twenty hours. A small dip, but it comes back so often that it adds up' },
  { id: 'jupiter', name: 'Jupiter, seen from afar', star: 'the Sun', period: 4332.59, a: 5.2038, radius: 10.973, mass: 317.83, tilt: 90, sr: 1, sm: 1, kelvin: 5772, crosses: true, note: 'Easy to see when it happens, but it happens for one day every twelve years' },
  { id: 'earth', name: 'Earth, seen from afar', star: 'the Sun', period: 365.256, a: 1, radius: 1, mass: 1, tilt: 90, sr: 1, sm: 1, kelvin: 5772, crosses: true, note: 'This is what someone out there would have to spot to find us' },
];

/** Share of the starlight hidden, ignoring the darker edge of the star. */
export const depth = (w: World): number => (w.radius / (w.sr * SUN_IN_EARTHS)) ** 2;
/** Sizes and distances in star radii. */
export const ratio = (w: World): number => w.radius / (w.sr * SUN_IN_EARTHS);
export const orbit = (w: World): number => (w.a * AU_IN_SUNS) / w.sr;
/** Where the planet is on the sky at a phase (0 is the middle of the crossing), in star radii. z is toward us. Whether it passes above or below the middle cannot be told, so above. */
export function place(w: World, phase: number): { x: number; y: number; z: number } {
  const t = phase * 2 * Math.PI, r = orbit(w), i = w.tilt * DEG;
  return { x: r * Math.sin(t), y: r * Math.cos(t) * Math.cos(i), z: r * Math.cos(t) * Math.sin(i) };
}
/** Area shared by a unit disc and a disc of radius k whose centres are d apart, as a share of the unit disc. */
export function covered(d: number, k: number): number {
  if (d >= 1 + k) return 0;
  if (d <= Math.abs(1 - k)) return Math.min(1, k * k);
  const a = Math.acos((d * d + 1 - k * k) / (2 * d)), b = Math.acos((d * d + k * k - 1) / (2 * d * k));
  return (a + k * k * b - 0.5 * Math.sqrt(Math.max(0, (1 + k - d) * (d + k - 1) * (d - k + 1) * (d + k + 1)))) / Math.PI;
}
const LIMB = 0.6;
/** Brightness of the star with the planet at a phase, 1 being the star alone. Its edge is darker than its middle, which rounds the dip. */
export function light(w: World, phase: number): number {
  const p = place(w, phase);
  if (p.z < 0) return 1;
  const d = Math.hypot(p.x, p.y), hid = covered(d, ratio(w));
  if (!hid) return 1;
  const mu = Math.sqrt(Math.max(0, 1 - Math.min(d, 0.995) ** 2));
  return 1 - (hid * (1 - LIMB * (1 - mu))) / (1 - LIMB / 3);
}
/** Length of a crossing, hours. 0 if it misses. */
export function hours(w: World): number {
  const r = orbit(w), k = ratio(w), b = r * Math.cos(w.tilt * DEG), h = (1 + k) ** 2 - b * b;
  return h <= 0 ? 0 : (w.period * 24 / Math.PI) * Math.asin(Math.min(1, Math.sqrt(h) / (r * Math.sin(w.tilt * DEG))));
}
/** Chance that an orbit like this one happens to be lined up with us. */
export const luck = (w: World): number => 1 / orbit(w);

/** Speed of the star's wobble along our line of sight, metres a second. */
export const wobble = (w: World): number =>
  28.4329 * ((w.mass / 317.83) * Math.sin(w.tilt * DEG)) * (w.sm + w.mass / SUN_MASS) ** (-2 / 3) * (w.period / YEAR) ** (-1 / 3);
/** Away from us is positive. The star moves opposite to the planet, which is coming no nearer in mid-crossing. */
export const speed = (w: World, phase: number): number => wobble(w) * Math.sin(-phase * 2 * Math.PI) || 0;
/** Radius of the circle the star itself makes, km. */
export const starCircle = (w: World): number => (w.a * 149597870.7 * w.mass) / (w.sm * SUN_MASS + w.mass);

export interface Tool { id: string; name: string; /** Error in one hour's brightness, parts per million. */ ppm: number; /** Error in one speed reading, m/s. */ ms: number }
export const TOOLS: readonly Tool[] = [
  { id: 'small', name: 'Small telescope on the ground', ppm: 2000, ms: 50 },
  { id: 'space', name: 'Good telescope in space', ppm: 60, ms: 1 },
  { id: 'best', name: 'The best there is', ppm: 20, ms: 0.3 },
];
/** How many crossings happen while you watch. */
export const crossings = (w: World, days: number): number => (hours(w) ? Math.floor(days / w.period) : 0);
/** How far the dip stands out above the noise, once every crossing is stacked. */
export const dipSignal = (w: World, t: Tool, days: number): number =>
  (depth(w) * 1e6 / t.ppm) * Math.sqrt(crossings(w, days) * hours(w));
/** The same for the wobble, with one reading a night. */
export const wobbleSignal = (w: World, t: Tool, days: number): number => (wobble(w) / t.ms) * Math.sqrt(Math.max(1, days) / 2);
/** Kepler's rule: three crossings at least, standing 7.1 times above the noise. */
export const dipFound = (w: World, t: Tool, days: number): boolean => crossings(w, days) >= 3 && dipSignal(w, t, days) >= 7.1;
/** A wobble has to be followed all the way round, too. */
export const wobbleFound = (w: World, t: Tool, days: number): boolean => days >= w.period && wobbleSignal(w, t, days) >= 7.1;

/** The same scatter every time for the same number. Roughly a bell curve of width 1. */
export function scatter(i: number): number {
  let s = 0;
  for (let k = 0; k < 6; k++) { const v = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; s += v - Math.floor(v); }
  return (s - 3) / Math.SQRT1_2;
}
/** Known planets by how they were found, from the archive on the same day. */
export const FOUND = { dips: 4803, wobbles: 1207, all: 6488 };
