/** Newton's cannon, and an aeroplane that falls on purpose. Pure: no drawing. */
export const GM = 398600.4418, R = 6371, HIGH = 400;
export const START = R + HIGH;
/** Speeds, km/s, that just keep it up and that let it go for good, from that height. */
export const ROUND = Math.sqrt(GM / START), AWAY = Math.sqrt((2 * GM) / START);
/** Share of the pull at the ground that is left at this height, km. */
export const pull = (km: number): number => (R / (R + km)) ** 2;
/** Distance from Earth's middle after going this angle round, for a sideways shot. */
export const radius = (v: number, turn: number): number => { const k = (v * v * START) / GM - 1, d = 1 + k * Math.cos(turn); return d <= 0 ? Infinity : (START * (1 + k)) / d; };
export type Fate = 'lands' | 'round' | 'away';
export interface Shot { fate: Fate; /** Km over the ground before it lands. */ reach: number; /** Farthest from the ground, km. */ top: number; /** One lap, minutes. */ minutes: number }
export function shot(v: number): Shot {
  if (v >= AWAY) return { fate: 'away', reach: 0, top: Infinity, minutes: Infinity };
  const k = (v * v * START) / GM - 1, other = START * (1 + k) / (1 - k);
  if (other < R) return { fate: 'lands', reach: R * Math.acos(Math.max(-1, (START * (1 + k) / R - 1) / k)), top: HIGH, minutes: 0 };
  return { fate: 'round', reach: 0, top: Math.max(HIGH, other - R), minutes: (2 * Math.PI * Math.sqrt(((START + other) / 2) ** 3 / GM)) / 60 };
}
/** One hump: pull up hard, let go, pull out hard. Seconds. */
export const FLOAT = 22, PRESS = 1.8, PULL_UP = FLOAT / 2 / (PRESS - 1), HUMP = FLOAT + 2 * PULL_UP, ALONG = 0.18;
/** What a scale under your feet would say, as a share of your weight. */
export const load = (t: number): number => { const s = ((t % HUMP) + HUMP) % HUMP; return s > PULL_UP && s < PULL_UP + FLOAT ? 0 : PRESS; };
/** Km along and km up, from the lowest point. */
export function plane(t: number): [number, number] {
  const G = 9.81e-3, s = ((t % HUMP) + HUMP) % HUMP, a = (PRESS - 1) * G, v = a * PULL_UP, h = (a * PULL_UP ** 2) / 2;
  const up = s < PULL_UP ? (a * s * s) / 2 : s < PULL_UP + FLOAT ? h + v * (s - PULL_UP) - (G * (s - PULL_UP) ** 2) / 2 : (a * (HUMP - s) ** 2) / 2;
  return [ALONG * t, up];
}
