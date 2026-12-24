/** Gamma-ray bursts. Pure: no drawing. */
export const LAST = 40;
/** When the jets break out of the star, in seconds. */
export const OUT = 10;
/** The share of the sky that two opposite beams light up, for a half-width in degrees. */
export const share = (deg: number): number => 1 - Math.cos((deg * Math.PI) / 180);
export const oneIn = (deg: number): number => 1 / share(deg);
/** How bright the burst is, 0 to 1, seen from inside the beam: jagged, then fading. */
export function burst(t: number): number {
  if (t < OUT) return 0; const s = t - OUT, spikes: [number, number, number][] = [[1.2, 0.5, 0.7], [4, 0.8, 1], [6.2, 0.4, 0.55], [9.5, 1.1, 0.85], [13, 0.6, 0.4]];
  return Math.min(1, spikes.reduce((v, [at, w, h]) => v + h * Math.exp(-(((s - at) / w) ** 2)), 0.12 * Math.exp(-s / 14)));
}
