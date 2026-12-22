/** The bubble of nearby exploded stars, and what fell on Earth. Parsecs and millions of years ago throughout. */
import { FAMILIES, IRON, STEPS } from '../data/bubble';
import { add, dist, lerp, scale, sub, type Vec3 } from './vec';

/** Best fit of Zucker et al. (2022): first explosion, time between explosions, centre. */
export const BUBBLE = { born: 14.39, every: 1.06, centre: [39, 7, -18] as Vec3 };
export const OLDEST = 15;
/** Their formula, with their fitted thickness of the gas (2.71 atoms per cubic cm) and heat loss (0.7). */
export const bubbleRadius = (ago: number): number =>
  ago >= BUBBLE.born ? 0 : 83 * 0.3 ** 0.2 * (BUBBLE.every / 0.1) ** -0.2 * 2.71 ** -0.2 * (BUBBLE.born - ago) ** 0.6;

/** The Sun's own drift against its neighbours, km/s, and km/s to parsecs per million years. */
const DRIFT: Vec3 = [10, 15.4, 7.8];
const PC_PER_MYR = 1.0227;
export const sunAt = (ago: number): Vec3 => scale(DRIFT, -PC_PER_MYR * ago);
/** Is the Sun inside the bubble? */
export const inside = (ago: number): boolean => dist(sunAt(ago), BUBBLE.centre) < bubbleRadius(ago);

/** Where a family was, or null before its birth. */
export function familyAt(i: number, ago: number): Vec3 | null {
  const { path } = FAMILIES[i]!;
  const first = STEPS.length - path.length;
  if (ago > STEPS[first]!) return null;
  let k = first;
  while (k < STEPS.length - 2 && ago < STEPS[k + 1]!) k++;
  const [a, b] = [STEPS[k]!, STEPS[k + 1]!];
  return lerp(path[k - first] as unknown as Vec3, path[k + 1 - first] as unknown as Vec3, (a - ago) / (a - b));
}

export interface Blast { ago: number; pos: Vec3 }
/** One explosion every 1.06 million years, by turns in the two oldest families. The true times and places are not known. */
export const BLASTS: readonly Blast[] = Array.from({ length: Math.floor(BUBBLE.born / BUBBLE.every) + 1 }, (_, i) => {
  const ago = BUBBLE.born - i * BUBBLE.every;
  const off = (k: number) => 14 * Math.sin(i * 2.4 + k * 2.1);
  return { ago, pos: add(familyAt(i % 2, ago)!, [off(0), off(1), off(2)]) };
});
export const blastsBy = (ago: number): number => BLASTS.filter((b) => b.ago >= ago).length;
/** From the Sun to the nearer of the two families whose heaviest stars have been exploding. */
export const nearestFamily = (ago: number): number =>
  Math.min(...[0, 1].map((i) => familyAt(i, ago)).filter((p): p is Vec3 => p !== null).map((p) => dist(p, sunAt(ago))));
/** From the Sun's point of view, in galactic axes. */
export const fromSun = (p: Vec3, ago: number): Vec3 => sub(p, sunAt(ago));

const HALF_LIFE = 2.6;
/** Iron-60 share of the crust at a depth of time; `fresh` undoes the decay since it fell. */
export function ironAt(ago: number, fresh: boolean): number | null {
  let best: number | null = null, near = 0.42;
  for (const [t, v] of IRON) if (Math.abs(t - ago) < near) { near = Math.abs(t - ago); best = v * (fresh ? 2 ** (t / HALF_LIFE) : 1); }
  return best;
}

export const LY = 3.26156;
/** Peak brightness of an ordinary exploding heavy star, as a multiple of the full Moon. */
export const fullMoons = (pc: number): number => 10 ** (0.4 * (17 - 5 * Math.log10(pc / 10) - 12.7));
export type Harm = 'severe' | 'maybe' | 'mild' | 'none';
export const harm = (pc: number): Harm => (pc <= 10 ? 'severe' : pc <= 20 ? 'maybe' : pc <= 100 ? 'mild' : 'none');
