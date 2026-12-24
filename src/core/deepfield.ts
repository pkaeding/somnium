/** Counting galaxies by staring at one small patch. Pure: no drawing. */
export const SIDE_ARCMIN = 2.4, SEEN = 10000, WAIT_HOURS = 271;
const WHOLE = 4 * Math.PI * (10800 / Math.PI) ** 2;
/** How many such patches cover the whole sky. */
export const PATCHES = WHOLE / SIDE_ARCMIN ** 2;
/** Galaxies that show after so many hours: the longer you wait, the fainter you see. */
export const showing = (hours: number): number => Math.round(SEEN * (Math.max(0, hours) / WAIT_HOURS) ** 0.6);
export const hoursAt = (k: number): number => (k <= 0 ? 0 : (WAIT_HOURS + 1) ** k - 1);
export const ALL = PATCHES * SEEN;
