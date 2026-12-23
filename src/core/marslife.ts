/** Days, seasons and years on Mars, after Allison and McEwen (2000). Pure: no drawing. */
import { DEG } from './units';

/** One Martian day, ms. */
export const SOL_MS = 88775244;
/** Sols in a year, spring to spring. */
export const YEAR_SOLS = 668.59;
export const GALE = { lat: -5.4, lon: 137.8 };
const days = (ms: number) => ms / 864e5 + 2440587.5 + 69.2 / 86400 - 2451545;
const mod = (x: number, n: number) => ((x % n) + n) % n;
/** Sols since the usual starting point, in 1873. */
export const solCount = (ms: number): number => (days(ms) - 4.5) / 1.0274912517 + 44796 - 0.0009626;
/** Average Sun time at a longitude, in hours of 1/24 sol. */
export const clockAt = (ms: number, lonEast: number): number => mod(24 * solCount(ms) + lonEast / 15, 24);
/** Where Mars is in its year: 0 when northern spring begins, 90 at northern midsummer. */
export function seasonAngle(ms: number): number {
  const d = days(ms), M = (19.3871 + 0.52402073 * d) * DEG;
  return mod(270.3871 + 0.524038496 * d + (10.691 + 3e-7 * d) * Math.sin(M) + 0.623 * Math.sin(2 * M) + 0.05 * Math.sin(3 * M) + 0.005 * Math.sin(4 * M), 360);
}
/** Mars to the Sun, AU. */
export const sunAway = (ms: number): number => { const M = (19.3871 + 0.52402073 * days(ms)) * DEG; return 1.52367934 * (1.00436 - 0.09309 * Math.cos(M) - 0.004336 * Math.cos(2 * M) - 0.00031 * Math.cos(3 * M)); };
/** The next moment at or after `ms` when the season angle reaches `angle`. */
export function whenSeason(ms: number, angle: number): number {
  let t = ms + (mod(angle - seasonAngle(ms), 360) / 360) * YEAR_SOLS * SOL_MS;
  for (let i = 0; i < 30; i++) t -= ((mod(seasonAngle(t) - angle + 180, 360) - 180) / 360) * YEAR_SOLS * SOL_MS * 0.9;
  return t;
}
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const seasonOf = (angle: number, south: boolean): (typeof SEASONS)[number] => SEASONS[(Math.floor(mod(angle, 360) / 90) + (south ? 2 : 0)) % 4]!;
/** Air temperature at Gale through an average sol, °C: a smooth curve through the usual high and low. */
export function airTemp(hour: number): number {
  const [low, high, tl, th] = [-70, 0, 5.5, 15], h = mod(hour - tl, 24), up = th - tl;
  return h < up ? low + ((high - low) * (1 - Math.cos((Math.PI * h) / up))) / 2 : low + (high - low) * ((1 + Math.cos(Math.PI * Math.min(1, ((h - up) / (24 - up)) ** 0.7))) / 2);
}
/** Gravity against Earth's. */
export const PULL = 3.72 / 9.81;
/** After how many sols a person keeping Mars hours is back in step with Earth's. */
export const ROUND_THE_CLOCK = 864e5 / (SOL_MS - 864e5);
/** Days between chances to set off, as Earth catches up with Mars. */
export const WINDOW_DAYS = 1 / (1 / 365.256 - 1 / 686.98);
