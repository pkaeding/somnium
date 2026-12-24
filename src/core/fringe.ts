/** The far reaches of the solar system. Pure: no drawing. Distances in AU. */
export const NEAR = Math.log10(12), FAR = Math.log10(3e5);
/** Voyager 1's speed, AU a year, and how far out it was on 18 November 2026: one light-day. */
export const PACE = 3.57, LIGHT_DAY = 173.1, REACHED = Date.UTC(2026, 10, 18);
export const voyagerAt = (ms: number): number => LIGHT_DAY + ((ms - REACHED) / (365.25 * 86400e3)) * PACE;
export const years = (au: number, ms: number): number => (au - voyagerAt(ms)) / PACE;
export const BUBBLE = 121, KUIPER: readonly [number, number] = [30, 50], OORT: readonly [number, number] = [2000, 100000], PROXIMA = 268000;
export const SEDNA = { near: 76, e: 0.85 } as const;
export const ZONES: readonly { from: number; name: string; note: string }[] = [
  { from: 0, name: 'Among the planets', note: 'Neptune, 30 times as far out as the Earth, is the last of them. That is one way to say where it ends' },
  { from: 34, name: 'The Kuiper belt', note: 'A ring of icy worlds beyond Neptune. Pluto is one of the largest. New Horizons flew through it' },
  { from: 80, name: 'The edge of the solar wind', note: 'The Sun blows a bubble of thin, fast gas, the heliosphere. At about 121 times the Earth’s distance the wind from other stars stops it. Voyager 1 crossed that line, the heliopause, in 2012' },
  { from: 260, name: 'The empty gap', note: 'Very little is known to be here. Sedna, a small red world, swings out this way and takes over ten thousand years to go once round' },
  { from: 1500, name: 'The Oort cloud', note: 'Perhaps a trillion lumps of ice, all still held by the Sun. No one has ever seen one there. We know of it only from the comets that fall in, from every direction' },
  { from: 130000, name: 'Out of the Sun’s reach', note: 'Out here, other stars and the galaxy pull harder than the Sun does. This is the truest end. The next star is not far beyond' },
];
export const zone = (au: number) => [...ZONES].reverse().find((z) => au >= z.from)!;
