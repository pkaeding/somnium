/** How many others might there be? Frank Drake's sum, and how far apart they would sit. Pure: no drawing. */
export const STARS = 2e11;
/** Stars born in the galaxy in a year. */
export const BORN = 2;
/** Stars in a cubic light-year near the Sun, and how thick the crowd is either side of the plane, light-years. */
const [CROWD, HALF] = [0.004, 1000];
export interface Guess { /** Stars with a mild rocky world; of those, with life; of those, with radios. */ mild: number; life: number; radio: number; /** Years they last. */ years: number }
export const GUESSES: Readonly<Record<'hopeful' | 'middling' | 'lonely', Guess>> = {
  hopeful: { mild: 0.5, life: 1, radio: 0.1, years: 1e6 }, middling: { mild: 0.3, life: 0.1, radio: 0.01, years: 1e4 }, lonely: { mild: 0.1, life: 1e-6, radio: 1e-3, years: 1e4 },
};
/** Others in the galaxy at any one time, on average. */
export const others = (g: Guess): number => BORN * g.mild * g.life * g.radio * g.years;
/** Chance that there is at least one, now. */
export const company = (n: number): number => 1 - Math.exp(-n);
/** Stars within `ly` of here. Good to within a factor of two or so. */
export function starsNear(ly: number): number {
  const v = ly < HALF ? (4 / 3) * Math.PI * ly ** 3 : Math.PI * (2 * HALF * ly ** 2 - (2 / 3) * HALF ** 3);
  return Math.min(STARS, CROWD * v);
}
/** As likely as not, the nearest is within this distance, light-years. Null if there is probably nobody. */
export function nearest(n: number): number | null {
  if (n < Math.LN2) return null;
  let [a, b] = [0.1, 1e5];
  for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if ((starsNear(m) / STARS) * n < Math.LN2) a = m; else b = m; }
  return a;
}
/** Is there time for a question and an answer before one side is gone? */
export const canTalk = (ly: number, years: number): boolean => 2 * ly < years;
/** Each place on the map is lived in for one lifetime, then the light goes on somewhere else. */
export function spell(slot: number, lifetimes: number): { turn: number; age: number } {
  const t = lifetimes + ((slot * 0.618034) % 1); return { turn: Math.floor(t), age: t - Math.floor(t) };
}
