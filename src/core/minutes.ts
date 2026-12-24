/** The first minutes: neutrons, protons and the first helium. Pure: no drawing. Simple fits to the known history, good to a few per cent. */
export const FROM = 1, TO = 1200, ALL = 480;
/** Degrees (kelvin), t seconds after the start. */
export const heat = (t: number): number => ((0.99 + 0.34 * Math.min(1, Math.max(0, Math.log(t / 4) / Math.log(25)))) * 1e10) / Math.sqrt(t);
/** The share of neutrons among protons and neutrons, before any join up. Hot, they swap freely; then the swapping stops and they only decay. */
export const neutrons = (t: number): number => Math.max(1 / (1 + Math.exp(1.293 / (heat(t) * 8.617e-11))), 0.158 * Math.exp(-t / 879));
/** How far the joining has gone, 0 to 1. It has to wait until light is too weak to knock the first pairs apart. */
export const joined = (t: number): number => { const x = Math.min(1, Math.max(0, (t - 190) / 170)); return x * x * (3 - 2 * x); };
/** Share of the weight that ends as helium: every neutron takes a proton with it. */
export const HELIUM = 2 * neutrons(275);
