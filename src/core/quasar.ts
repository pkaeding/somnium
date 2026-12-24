/** A black hole being fed. Pure: no drawing. Suns, years. */
/** Light, in Suns, from swallowing this many Suns a year, if a tenth of the weight comes out as light. */
export const shine = (feed: number): number => feed * 1.48e12;
/** More light than this blows the food away. */
export const most = (weight: number): number => 3.2e4 * weight;
/** Across, in times the distance from Sun to Earth: the edge of the hole. */
export const edge = (weight: number): number => (2 * weight * 2.95325) / 149597870.7;
export const MILKY = 2.5e10;
/** 3C 273: right ascension and declination, degrees. */
export const BRIGHTEST = { ra: 187.278, dec: 2.052, weight: 9e8, ly: 2.4e9, mag: 12.9, suns: 4e12 };
