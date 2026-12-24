/** What keeps the Sun alight. Pure: no drawing. */
const KG = 1.98847e30, WATTS = 3.828e26, C = 299792458, YEAR = 3.156e7;
/** Hydrogen and helium, by weight. */
export const H = 1.007825, HE = 4.002602;
/** The part of the weight that turns into light. */
export const LOST = 1 - HE / (4 * H);
export const FUELS = [
  { id: 'coal', label: 'Coal', years: (KG * 3e7) / WATTS / YEAR }, { id: 'shrink', label: 'Its own fall inward', years: (6.6743e-11 * KG * KG) / 6.957e8 / WATTS / YEAR },
  { id: 'hydrogen', label: 'Joining hydrogen', years: (0.1 * KG * LOST * C * C) / WATTS / YEAR },
] as const;
/** Tonnes of the Sun that become light each second. */
export const TONNES = WATTS / (C * C) / 1000;
/** Watts from a cubic metre at the very middle, and from the same of you. */
export const MIDDLE = 276, YOU = 1200;
/** Where in the chain, 0 to 3: which join is happening, and how far along it is. */
export const step = (k: number): { n: number; f: number } => { const x = Math.max(0, Math.min(2.9999, k)); return { n: Math.floor(x), f: x - Math.floor(x) }; };
