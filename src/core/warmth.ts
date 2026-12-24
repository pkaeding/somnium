/** How warm a world is, with and without its air. Pure: no drawing. */
export type Place = 'mercury' | 'venus' | 'earth' | 'mars';
/** Distance in AU; share of sunlight sent straight back; the real average at the ground, °C; pressure against ours. */
export const WORLDS: Record<Place, { name: string; au: number; back: number; real: number; air: number; gas: string }> = {
  mercury: { name: 'Mercury', au: 0.387, back: 0.07, real: 167, air: 0, gas: 'Next to none' },
  venus: { name: 'Venus', au: 0.723, back: 0.76, real: 464, air: 92, gas: '96.5% carbon dioxide, under clouds of sulfuric acid' },
  earth: { name: 'Earth', au: 1, back: 0.3, real: 15, air: 1, gas: 'Mostly nitrogen and oxygen. Water vapour and 0.04% carbon dioxide do the warming' },
  mars: { name: 'Mars', au: 1.524, back: 0.25, real: -63, air: 0.006, gas: 'Carbon dioxide, but very thin' },
};
/** Sunlight in, heat out, and nothing in the way: °C, averaged over the whole globe. */
export const bare = (au: number, back: number): number => 278.6 * ((1 - back) / au ** 2) ** 0.25 - 273.15;
/** Layers of blanket needed to bring it up to this: each layer catches all the heat from below and sends half back. */
export const layers = (from: number, to: number): number => ((to + 273.15) / (from + 273.15)) ** 4 - 1;
export const under = (from: number, blankets: number): number => (from + 273.15) * (1 + blankets) ** 0.25 - 273.15;
