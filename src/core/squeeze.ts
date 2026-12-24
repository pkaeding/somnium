/** Squeezing things until light can't leave. Pure: no drawing. Suns, km. */
export const LIGHT = 299792.458, GM = 1.32712e11, SUN_KG = 1.98847e30;
export const edge = (suns: number): number => (2 * GM * suns) / LIGHT ** 2;
/** Speed needed to leave, km a second. */
export const escape = (suns: number, km: number): number => Math.sqrt((2 * GM * suns) / km);
/** Weight at the surface against Earth's. Newton's sum. */
export const pull = (suns: number, km: number): number => (GM * suns) / km ** 2 / 0.00980665;
/** Tonnes in a teaspoon (5 ml). */
export const spoon = (suns: number, km: number): number => ((suns * SUN_KG) / ((4 / 3) * Math.PI * (km * 1000) ** 3)) * 5e-6 / 1000;
/** Seconds that pass on the surface for each one far away. */
export const slow = (suns: number, km: number): number => Math.sqrt(Math.max(0, 1 - edge(suns) / km));
export const THINGS = [{ value: 'sun', label: 'The Sun', suns: 1, km: 695700 }, { value: 'earth', label: 'The Earth', suns: 3.0035e-6, km: 6371 }] as const;
