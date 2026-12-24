/** Two neutron stars run together, as in August 2017. Pure: no drawing. Suns, km, seconds. */
const GM = 1.32712e11, C = 299792.458;
export const PAIR = 2.74, CHIRP = 1.188, WIDE = 11, TOUCH = 2 * WIDE;
/** Pitch of the ripples this many seconds before the crash. */
export const pitch = (left: number): number => { const g = (GM * CHIRP) / C ** 3; return Math.min(1860, ((5 / (256 * Math.max(1e-6, left))) ** 0.375 * g ** -0.625) / Math.PI); };
/** km between them: they go round once for every two ripples. */
export const between = (left: number): number => Math.max(TOUCH, ((GM * PAIR) / (Math.PI * pitch(left)) ** 2) ** (1 / 3));
/** The slider runs from 100 seconds before to ten days after, and lingers near the crash. */
export const left = (k: number): number => (k < 0 ? 100 * (-k) ** 3 : 0);
export const days = (k: number): number => (k > 0 ? 10 * k ** 3 : 0);
/** Size of the cloud, in Earth-to-Sun distances, at a quarter of the speed of light. */
export const cloud = (d: number): number => (d * 86400 * C * 0.25) / 1.496e8;
/** All the gold ever dug up, as a cube. */
export const CUBE = 21.7, TONNES = CUBE ** 3 * 19.3, EARTH_TONNES = 5.972e21;
