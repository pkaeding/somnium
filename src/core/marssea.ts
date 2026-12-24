/** The lost seas of Mars. Pure: no drawing. */
import { SEAS } from '../data/marsheights';
export const DRY = -8000, TOP = 0;
/** Seas that people have argued for, by height above the zero level, in metres. */
export const CLAIMS = [
  { id: 'likely', level: -3800, label: 'The more likely sea' },
  { id: 'large', level: -2000, label: 'The largest anyone has argued for' },
  { id: 'now', level: DRY, label: 'Mars today' },
] as const;
/** Share of Mars under water, 0 to 1, and how deep that water would be if spread evenly, in metres. */
export function sea(level: number): { share: number; deep: number } {
  const i = Math.max(0, Math.min(SEAS.length - 2, Math.floor((level - DRY) / 250))), a = SEAS[i]!, b = SEAS[i + 1]!, t = Math.max(0, Math.min(1, (level - a[0]) / 250));
  return { share: (a[1] + (b[1] - a[1]) * t) / 100, deep: a[2] + (b[2] - a[2]) * t };
}
const MARS_KM2 = 4 * Math.PI * 3389.5 ** 2;
export const volume = (level: number): number => (sea(level).deep / 1000) * MARS_KM2;
/** All Earth's seas, and the Arctic Ocean, in cubic km. */
export const EARTH_SEAS = 1.335e9, ARCTIC = 1.88e7;
/** The spot at the bottom of the deepest hole, and one looking down on the northern plains. */
export const HELLAS = { lat: -42, lon: 70 }, NORTH = { lat: 48, lon: -35 };
