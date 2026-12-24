/** Falling and flying in other worlds' air. Pure: no drawing. SI units. */
export interface Air { id: string; name: string; g: number; rho: number; rain: string; wet: number }
export const AIRS: readonly Air[] = [
  { id: 'earth', name: 'Earth', g: 9.81, rho: 1.225, rain: 'water', wet: 1000 },
  { id: 'titan', name: 'Titan', g: 1.352, rho: (146700 * 0.0277) / (8.314 * 93.7), rain: 'methane', wet: 450 },
  { id: 'mars', name: 'Mars', g: 3.72, rho: 0.02, rain: 'water', wet: 1000 },
];
export type Thing = 'you' | 'drop' | 'chute';
/** Weight, and size times bluntness. */
export function body(t: Thing, a: Air): { m: number; cda: number } {
  if (t === 'you') return { m: 80, cda: 0.7 };
  if (t === 'chute') return { m: 90, cda: 1.5 * 25 };
  const d = 0.005; return { m: ((a.wet - a.rho) * Math.PI * d ** 3) / 6, cda: 0.5 * Math.PI * (d / 2) ** 2 };
}
/** Fastest it can fall. */
export const steady = (t: Thing, a: Air): number => { const { m, cda } = body(t, a); return Math.sqrt((2 * m * a.g) / (a.rho * cda)); };
/** Fallen, and speed, this long after letting go from rest. */
export function fall(t: Thing, a: Air, s: number): { down: number; v: number } { const v = steady(t, a), x = (a.g * s) / v; return { down: ((v * v) / a.g) * (x > 20 ? x - Math.LN2 : Math.log(Math.cosh(x))), v: v * Math.tanh(x) }; }
export const timeDown = (t: Thing, a: Air, h: number): number => { const v = steady(t, a), x = (h * a.g) / (v * v); return (v / a.g) * (x > 20 ? x + Math.LN2 : Math.acosh(Math.exp(x))); };
/** A fall on Earth with no air that ends at this speed. */
export const likeJump = (v: number): number => (v * v) / (2 * 9.81);
/** Speed to stay up, and the work it takes, for 80 kg on wings of this many square metres that glide 8 forward for 1 down. */
export function flap(a: Air, wings: number): { v: number; watts: number } { const w = 85 * a.g, v = Math.sqrt((2 * w) / a.rho / wings); return { v, watts: (w * v) / 8 }; }
/** What a fit person can keep up. */
export const LEGS = 200;
