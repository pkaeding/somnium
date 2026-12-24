/** Where water could stay liquid round a star. Pure: no drawing. AU, light in Suns, thousands of millions of years. */
export const zone = (light: number): [number, number] => [0.95 * Math.sqrt(light), 1.67 * Math.sqrt(light)];
export const NOW = 4.57;
/** The Sun's light at each age, against now (Gough 1981). */
export const sunLight = (age: number): number => 1 / (1 + 0.4 * (1 - age / NOW));
/** When the inner edge passes this distance. */
export const leaves = (au: number): number => { const light = (au / 0.95) ** 2; return NOW * (1 - (1 / light - 1) / 0.4); };
export interface Family { id: string; name: string; light: number; color: string; planets: readonly [string, number][] }
export const FAMILIES: readonly Family[] = [
  { id: 'sun', name: 'The Sun', light: 1, color: '#fff2c0', planets: [['Mercury', 0.387], ['Venus', 0.723], ['Earth', 1], ['Mars', 1.524]] },
  { id: 'trappist', name: 'TRAPPIST-1, a red dwarf', light: 5.53e-4, color: '#ff8a5a', planets: [['b', 0.01154], ['c', 0.0158], ['d', 0.02227], ['e', 0.02925], ['f', 0.03849], ['g', 0.04683], ['h', 0.06189]] },
  { id: 'sirius', name: 'Sirius, a bright white star', light: 25, color: '#cfe0ff', planets: [] },
];
export const inside = (au: number, light: number): boolean => { const [a, b] = zone(light); return au >= a && au <= b; };
