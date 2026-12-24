/** What counts as a planet. Pure: no drawing. Earth weights, distances from the Sun in Earth's. */
/** How well a world rules its path (Margot, 2015): 1 or more means it can clear it in the Sun's lifetime. */
export const rule = (weight: number, au: number): number => (807 * weight) / au ** 1.125;
export interface World { id: string; name: string; weight: number; au: number; color: string }
export const WORLDS: readonly World[] = [
  { id: 'pluto', name: 'Pluto', weight: 0.00218, au: 39.5, color: '#e8d3b0' },
  { id: 'eris', name: 'Eris', weight: 0.0028, au: 67.9, color: '#ffffff' },
  { id: 'ceres', name: 'Ceres', weight: 0.000157, au: 2.77, color: '#c9bfb0' },
  { id: 'mars', name: 'Mars', weight: 0.107, au: 1.524, color: '#ff8a5a' },
  { id: 'earth', name: 'Earth', weight: 1, au: 1, color: '#8fb8ff' },
];
/** Everything astronomers have listed as a planet, and when. */
export const LISTED: readonly { name: string; au: number; from: number; to: number; small?: boolean }[] = [
  ...([['Mercury', 0.387], ['Venus', 0.723], ['Earth', 1], ['Mars', 1.524], ['Jupiter', 5.2], ['Saturn', 9.58]] as const).map(([name, au]) => ({ name, au, from: 0, to: 9999 })),
  { name: 'Uranus', au: 19.2, from: 1781, to: 9999 }, { name: 'Neptune', au: 30.1, from: 1846, to: 9999 }, { name: 'Pluto', au: 39.5, from: 1930, to: 2006 },
  ...([['Ceres', 2.77, 1801], ['Pallas', 2.77, 1802], ['Juno', 2.67, 1804], ['Vesta', 2.36, 1807], ['Astraea', 2.58, 1845], ['Hebe', 2.43, 1847], ['Iris', 2.39, 1847], ['Flora', 2.2, 1847], ['Metis', 2.39, 1848], ['Hygiea', 3.14, 1849], ['Parthenope', 2.45, 1850], ['Victoria', 2.33, 1850], ['Egeria', 2.58, 1850], ['Irene', 2.59, 1851], ['Eunomia', 2.64, 1851]] as const).map(([name, au, from]) => ({ name, au, from, to: 1852, small: true })),
];
export const listed = (year: number) => LISTED.filter((p) => year >= p.from && year < p.to);
