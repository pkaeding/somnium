/** What colour a hot thing is. Pure: no drawing. */
/** Light given out at each wavelength (nm), as a share of the most this temperature gives at any. */
export const peak = (kelvin: number): number => 2897771.955 / kelvin;
const raw = (nm: number, k: number): number => 1 / (nm ** 5 * Math.expm1(14387768.8 / (nm * k)));
export const glow = (nm: number, k: number): number => raw(nm, k) / raw(peak(k), k);
/** How much of all its light the eye can catch: 380 to 700 nm. */
export function seenShare(k: number): number { let s = 0; for (let nm = 380; nm < 700; nm += 2) s += raw(nm + 1, k) * 2; return s / ((Math.PI ** 4 / 15) * (k / 14387768.8) ** 4); }
/** Times as bright as the Sun, for the same patch of surface. */
export const patch = (k: number): number => (k / 5772) ** 4;
/** The classes, hottest first: the coolest of each, and share of ordinary stars, %. */
export const CLASSES = [['O', 33000, 0.00003], ['B', 10000, 0.12], ['A', 7300, 0.61], ['F', 6000, 3], ['G', 5300, 7.6], ['K', 3900, 12], ['M', 0, 76]] as const;
export const classOf = (k: number) => CLASSES.find((c) => k >= c[1])!;
/** What people call the colour. */
export const called = (k: number): string => (k < 3900 ? 'Orange-red' : k < 5300 ? 'Pale orange' : k < 6000 ? 'White, a touch of yellow' : k < 7300 ? 'White' : k < 10000 ? 'White, a touch of blue' : 'Blue-white');
