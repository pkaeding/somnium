/** When a pile of rock pulls itself into a ball, and what spinning does to it. Pure: no drawing. */
const G = 6.6743e-11;
export interface Stuff { id: 'rock' | 'ice'; name: string; /** kg/m3. */ density: number; /** Radius at which lumps give way, km. */ yields: number }
export const STUFF: Readonly<Record<Stuff['id'], Stuff>> = { rock: { id: 'rock', name: 'Rock', density: 3300, yields: 300 }, ice: { id: 'ice', name: 'Ice', density: 1200, yields: 200 } };
/** Gravity at the ground, m/s2. */
export const gravity = (km: number, density: number): number => (4 / 3) * Math.PI * G * density * km * 1000;
/** Speed that never falls back, m/s. */
export const escape = (km: number, density: number): number => Math.sqrt(2 * gravity(km, density) * km * 1000);
/** How far the shape strays from a ball, as a share of the radius. A sketch, set to agree with real worlds. */
export const lumps = (km: number, s: Stuff): number => 0.22 / (1 + (km / (0.75 * s.yields)) ** 4);
/** Weight per square metre at the foot of the highest mountain on Earth, near the most that rock will bear, Pa. */
export const BEARS = 2700 * 9.81 * 9000;
/** Highest mountain that would not sink or crumble, km. */
export const tallest = (km: number, density: number): number => BEARS / (density * gravity(km, density)) / 1000;
export const looks = (lump: number): 'lumpy' | 'nearly round' | 'round' => (lump > 0.06 ? 'lumpy' : lump > 0.012 ? 'nearly round' : 'round');

export interface World { id: string; name: string; /** Length of the three axes, km. */ size: readonly [number, number, number]; stuff: Stuff['id']; density: number; text: string }
export const WORLDS: readonly World[] = [
  { id: 'eros', name: 'Eros', size: [34.4, 11.2, 11.2], stuff: 'rock', density: 2670, text: 'An asteroid shaped like a shoe. A craft landed on it in 2001' },
  { id: 'phobos', name: 'Phobos', size: [25.9, 22.6, 18.3], stuff: 'rock', density: 1860, text: 'The bigger moon of Mars. Throw a ball hard and it might not come back' },
  { id: 'hyperion', name: 'Hyperion', size: [361.8, 258, 204], stuff: 'ice', density: 563, text: 'A moon of Saturn. Lumpy, spongy, and tumbling with no steady day' },
  { id: 'mimas', name: 'Mimas', size: [413.2, 391.5, 380.9], stuff: 'ice', density: 1150, text: 'A moon of Saturn, and about the smallest round world there is. It is ice, which gives way sooner than rock' },
  { id: 'vesta', name: 'Vesta', size: [569.2, 554.5, 452.5], stuff: 'rock', density: 3460, text: 'It was round once, while hot. Then a huge blow took off its south end, and it was too cold and stiff to mend' },
  { id: 'ceres', name: 'Ceres', size: [966.4, 962, 891.9], stuff: 'rock', density: 2160, text: 'The biggest asteroid, and close to a true ball, so it counts as a dwarf planet. The flattening comes from its nine-hour day' },
  { id: 'moon', name: 'The Moon', size: [3476, 3476, 3472], stuff: 'rock', density: 3340, text: 'Round to within a few parts in a thousand' },
  { id: 'earth', name: 'Earth', size: [12756, 12756, 12714], stuff: 'rock', density: 5514, text: 'Shrunk to a billiard ball, its mountains would be scratches too fine to feel' },
];
export const radius = (w: World): number => Math.cbrt(w.size[0] * w.size[1] * w.size[2]) / 2;

/** How fast a liquid ball must turn to settle at this squash: rate squared over pi G density (Maclaurin). `e` is the eccentricity. */
const maclaurin = (e: number) => ((2 * Math.sqrt(1 - e * e) * (3 - 2 * e * e)) / e ** 3) * Math.asin(e) - (6 * (1 - e * e)) / (e * e);
/** The most a ball can take: past this it can't settle. */
export const LIMIT = (() => { let best = { e: 0, w: 0 }; for (let e = 0.8; e < 0.99; e += 1e-4) { const w = maclaurin(e); if (w > best.w) best = { e, w }; } return best; })();
/** Shortest day, hours, for a liquid ball of this density. */
export const fastest = (density: number): number => (2 * Math.PI) / Math.sqrt(LIMIT.w * Math.PI * G * density) / 3600;
/** How much shorter it is from pole to pole than across the middle, 0 to about 0.63. Null if it would fly apart. */
export function squash(hours: number, density: number): number | null {
  const w = ((2 * Math.PI) / (hours * 3600)) ** 2 / (Math.PI * G * density);
  if (w > LIMIT.w) return null;
  let [a, b] = [0.02, LIMIT.e];
  for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (maclaurin(m) < w) a = m; else b = m; }
  return 1 - Math.sqrt(1 - a * a);
}
export interface Spinner { id: string; name: string; density: number; hours: number; /** Measured flattening. */ real: number; text: string }
export const SPINNERS: readonly Spinner[] = [
  { id: 'earth', name: 'Earth', density: 5514, hours: 23.93, real: 1 / 298.26, text: '43 km wider across the equator than from pole to pole' },
  { id: 'jupiter', name: 'Jupiter', density: 1326, hours: 9.93, real: 0.0649, text: 'You can see the squash through a small telescope' },
  { id: 'saturn', name: 'Saturn', density: 687, hours: 10.56, real: 0.098, text: 'The flattest planet: a tenth shorter from pole to pole' },
];
