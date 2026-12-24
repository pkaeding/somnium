/** Stars that beat, and tell us how far away they are. Pure: no drawing. Days, magnitudes, light-years. */
import { rng } from './galaxy';
/** True brightness from the beat (Benedict and others, 2007). */
export const trueMag = (days: number): number => -2.43 * (Math.log10(days) - 1) - 4.05;
export const suns = (days: number): number => 10 ** (0.4 * (4.83 - trueMag(days)));
export const distance = (mag: number, days: number): number => 3.2616 * 10 ** ((mag - trueMag(days) + 5) / 5);
/** Brightness through one beat: up fast, down slowly. In magnitudes, so -1 is brightest and 1 faintest. */
export const beat = (phase: number): number => { const p = ((phase % 1) + 1) % 1, up = 0.27; return p < up ? Math.cos((Math.PI * p) / up) : -Math.cos((Math.PI * (p - up)) / (1 - up)); };
export const ANDROMEDA = { days: 31.4, mag: 19.3, swing: 0.6 };
/** Nights when somebody looked: made up, with the real star's beat. */
export const NIGHTS: readonly { day: number; mag: number }[] = (() => { const d = rng(31); return Array.from({ length: 42 }, () => { const day = 260 * d(); return { day, mag: ANDROMEDA.mag + ANDROMEDA.swing * beat(day / ANDROMEDA.days) + 0.1 * (d() - 0.5) }; }); })();
/** The nights laid over one another as if the beat were this long. */
export const fold = (days: number): { phase: number; mag: number }[] => NIGHTS.map((n) => ({ phase: (n.day / days) % 1, mag: n.mag })).sort((a, b) => a.phase - b.phase);
/** How ragged the folded curve is: small when the guess is right. */
export const ragged = (days: number): number => { const f = fold(days); return f.reduce((s, p, i) => s + Math.abs(p.mag - f[(i + 1) % f.length]!.mag), 0) / f.length; };
