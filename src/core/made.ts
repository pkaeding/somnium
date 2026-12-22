/** What a person is made of, and which kind of star made it. */
import type { Vec3 } from './vec';

export const SOURCES = [
  { id: 'bang', name: 'The Big Bang', color: '#a9c4ff', how: 'the first minutes of the universe' },
  { id: 'gentle', name: 'Dying stars like the Sun', color: '#55d8bd', how: 'stars like the Sun and a few times heavier, which puff their outer layers away as they die' },
  { id: 'heavy', name: 'Exploding heavy stars', color: '#ff9d4d', how: 'heavy stars that burned fast and blew up' },
  { id: 'dwarf', name: 'Exploding white dwarfs', color: '#ff6f91', how: 'white dwarfs, the embers of dead stars, that took on too much and blew up' },
  { id: 'rare', name: 'Colliding neutron stars and other rare blasts', color: '#c9a0ff', how: 'rare, violent events: neutron stars colliding, and perhaps some unusual explosions. Which matters most is still argued over' },
] as const;
type Shares = readonly [bang: number, gentle: number, heavy: number, dwarf: number, rare: number];
export interface Element { id: string; name: string; /** Grams in a 70 kg adult. */ grams: number; weight: number; shares: Shares; job: string; where?: 'bone' | 'neck' }
export const ELEMENTS: readonly Element[] = [
  { id: 'O', name: 'Oxygen', grams: 45000, weight: 16, shares: [0, 0.08, 0.92, 0, 0], job: 'Most of your weight, nearly all of it in water' },
  { id: 'C', name: 'Carbon', grams: 13000, weight: 12.01, shares: [0, 0.49, 0.51, 0, 0], job: 'The backbone of fat, protein, sugar and DNA' },
  { id: 'H', name: 'Hydrogen', grams: 7000, weight: 1.008, shares: [1, 0, 0, 0, 0], job: 'In your water and in nearly every molecule you have. It is as old as the universe' },
  { id: 'N', name: 'Nitrogen', grams: 1800, weight: 14.01, shares: [0, 0.74, 0.26, 0, 0], job: 'In all your proteins and your DNA' },
  { id: 'Ca', name: 'Calcium', grams: 1000, weight: 40.08, shares: [0, 0.07, 0.54, 0.39, 0], job: 'Hardens your bones and teeth, and makes muscles pull', where: 'bone' },
  { id: 'P', name: 'Phosphorus', grams: 780, weight: 30.97, shares: [0, 0.06, 0.94, 0, 0], job: 'In your bones, your DNA, and the molecule that carries energy about', where: 'bone' },
  { id: 'K', name: 'Potassium', grams: 140, weight: 39.1, shares: [0, 0, 0.95, 0.05, 0], job: 'Lets your nerves fire and your heart beat' },
  { id: 'S', name: 'Sulphur', grams: 140, weight: 32.06, shares: [0, 0.08, 0.63, 0.29, 0], job: 'Holds proteins in shape, above all in hair and nails' },
  { id: 'Na', name: 'Sodium', grams: 100, weight: 22.99, shares: [0, 0.1, 0.9, 0, 0], job: 'Half of salt. Keeps your water in balance and nerves firing' },
  { id: 'Cl', name: 'Chlorine', grams: 95, weight: 35.45, shares: [0, 0, 1, 0, 0], job: 'The other half of salt, and part of your stomach acid' },
  { id: 'Mg', name: 'Magnesium', grams: 19, weight: 24.31, shares: [0, 0.09, 0.91, 0, 0], job: 'Helps hundreds of enzymes do their work' },
  { id: 'Fe', name: 'Iron', grams: 4.2, weight: 55.85, shares: [0, 0.05, 0.35, 0.6, 0], job: 'Carries oxygen in your blood, and makes it red. About as much as a small nail' },
  { id: 'F', name: 'Fluorine', grams: 2.6, weight: 19, shares: [0, 0.51, 0.49, 0, 0], job: 'Toughens your teeth', where: 'bone' },
  { id: 'Zn', name: 'Zinc', grams: 2.3, weight: 65.38, shares: [0, 0.07, 0.9, 0.03, 0], job: 'Helps you heal and fight infection' },
  { id: 'Cu', name: 'Copper', grams: 0.072, weight: 63.55, shares: [0, 0.12, 0.88, 0, 0], job: 'Helps your cells turn food into energy' },
  { id: 'I', name: 'Iodine', grams: 0.02, weight: 126.9, shares: [0, 0.05, 0, 0, 0.95], job: 'Runs the gland in your neck that sets your body’s pace', where: 'neck' },
  { id: 'Au', name: 'Gold', grams: 0.0002, weight: 197, shares: [0, 0.06, 0, 0, 0.94], job: 'None that we know of. It just gets in with your food' },
];
export type Count = 'weight' | 'atoms';
export const amount = (e: Element, by: Count): number => (by === 'weight' ? e.grams : e.grams / e.weight);
const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0);
export const total = (by: Count): number => sum(ELEMENTS.map((e) => amount(e, by)));
/** Shares of the five sources in one element, or in the whole person. */
export const sharesOf = (e: Element | null, by: Count): number[] =>
  e ? [...e.shares] : SOURCES.map((_, k) => sum(ELEMENTS.map((x) => amount(x, by) * x.shares[k]!)) / total(by));

export const DOTS = 6000;
/** Capsules in metres: two ends and a radius. Feet at 0. */
const both = (a: Vec3, b: Vec3, r: number): [Vec3, Vec3, number][] => [[a, b, r], [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], r]];
export const FIGURE: readonly (readonly [Vec3, Vec3, number])[] = [
  [[0, 1.6, 0], [0, 1.67, 0.01], 0.092], [[0, 1.42, 0], [0, 1.54, 0], 0.052],
  ...both([0.08, 1.33, 0], [0.06, 1.05, 0], 0.105), ...both([0.06, 1.02, 0], [0.075, 0.93, 0], 0.105),
  ...both([0.17, 1.39, 0], [0.29, 1.13, -0.01], 0.047), ...both([0.29, 1.13, -0.01], [0.37, 0.88, 0.05], 0.036), ...both([0.375, 0.86, 0.05], [0.4, 0.75, 0.07], 0.032),
  ...both([0.095, 0.9, 0], [0.115, 0.5, 0.01], 0.075), ...both([0.115, 0.5, 0.01], [0.125, 0.09, -0.02], 0.05), ...both([0.125, 0.04, -0.03], [0.145, 0.03, 0.13], 0.035),
];
/** A repeatable stream of numbers in 0..1. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const volume = ([a, b, r]: readonly [Vec3, Vec3, number]): number => r * r * (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 1.33 * r);
const PARTS = FIGURE.map(volume), WHOLE = sum(PARTS);
/** Somewhere in the body: anywhere, along the bones, or in the neck. */
export function placeIn(rnd: () => number, where?: Element['where']): Vec3 {
  let pick = rnd() * WHOLE, i = 0;
  while (pick > PARTS[i]! && i < PARTS.length - 1) pick -= PARTS[i++]!;
  const [a, b, r] = FIGURE[where === 'neck' ? 1 : i]!;
  const t = rnd(), R = r * (where ? 0.3 : 1);
  let x = 0, y = 0, z = 0;
  do { x = 2 * rnd() - 1; y = 2 * rnd() - 1; z = 2 * rnd() - 1; } while (x * x + y * y + z * z > 1);
  return [a[0] + (b[0] - a[0]) * t + x * R, a[1] + (b[1] - a[1]) * t + y * R, a[2] + (b[2] - a[2]) * t + z * R];
}
export interface Dot { element: number; source: number; at: Vec3 }
/** One dot per equal share of the person. Rare elements get none; the scene lights a single one for them. */
export function dotsFor(by: Count): Dot[] {
  const rnd = dice(41);
  const all = total(by);
  const out: Dot[] = [];
  let owed = 0;
  ELEMENTS.forEach((e, element) => {
    owed += (amount(e, by) / all) * DOTS;
    const n = Math.round(owed) - out.length;
    for (let i = 0; i < n; i++) {
      // Even steps through the shares keep even a few dots true to them.
      let q = (i + 0.5) / n, source = 0;
      while (q > e.shares[source]! && source < 4) q -= e.shares[source++]!;
      out.push({ element, source, at: placeIn(rnd, e.where) });
    }
  });
  return out;
}
