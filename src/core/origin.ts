/** How the Moon was made, and how it has moved off since. Pure: no drawing. */
export interface Impact {
  /** Number of balls and of recorded moments. */
  count: number;
  hours: Float32Array;
  /** Bit 1: iron. Bit 2: came from Theia. */
  kind: Uint8Array;
  /** Places at each moment, thousandths of an Earth radius from the middle of Earth. */
  places: Int16Array;
  heat: Uint8Array;
}
export function unpackImpact(buf: ArrayBuffer): Impact {
  const [count, moments] = new Uint32Array(buf, 0, 2) as unknown as [number, number];
  const kindAt = 8 + 4 * moments;
  const placesAt = kindAt + ((count + 1) & ~1);
  return {
    count, hours: new Float32Array(buf, 8, moments), kind: new Uint8Array(buf, kindAt, count),
    places: new Int16Array(buf, placesAt, moments * count * 3), heat: new Uint8Array(buf, placesAt + moments * count * 6, moments * count),
  };
}
/** Everything at one time, by a smooth curve through the recorded moments. Places in Earth radii, on the ecliptic. */
export function impactAt(m: Impact, hour: number, places: Float32Array, heat: Float32Array): void {
  const H = m.hours;
  const last = H.length - 1;
  const t = Math.min(H[last]!, Math.max(H[0]!, hour));
  let k = 0;
  while (k < last - 1 && H[k + 1]! <= t) k++;
  const [a, b] = [H[k]!, H[k + 1]!];
  const w = b - a;
  const s = (t - a) / w;
  const n = m.count * 3;
  const before = Math.max(0, k - 1);
  const after = Math.min(last, k + 2);
  const [h00, h10, h01, h11] = [(1 + 2 * s) * (1 - s) ** 2, s * (1 - s) ** 2, s * s * (3 - 2 * s), s * s * (s - 1)];
  const [ga, gb] = [w / (b - H[before]!), w / (H[after]! - a)];
  const P = m.places;
  const at = (c: number) => {
    const [p0, p1, p2, p3] = [P[before * n + c]!, P[k * n + c]!, P[(k + 1) * n + c]!, P[after * n + c]!];
    return (h00 * p1 + h01 * p2 + h10 * (p2 - p0) * ga + h11 * (p3 - p1) * gb) / 1000;
  };
  for (let i = 0; i < m.count; i++) {
    places[i * 3] = at(i * 3);
    places[i * 3 + 1] = at(i * 3 + 2);
    places[i * 3 + 2] = -at(i * 3 + 1);
    heat[i] = (m.heat[k * m.count + i]! * (1 - s) + m.heat[(k + 1) * m.count + i]! * s) / 255;
  }
}

// ---- moving off ----

export const MOON_NOW_KM = 384400;
export const MOON_FIRST_KM = 25000;
const G = 6.6743e-11;
const [EARTH, MOON, RADIUS] = [5.9722e24, 7.342e22, 6.371e6];
const INERTIA = 0.3307 * EARTH * RADIUS ** 2;
const ALONE = (EARTH * MOON) / (EARTH + MOON);
const orbitSpin = (km: number) => ALONE * Math.sqrt(G * (EARTH + MOON) * km * 1000);
const TOTAL = INERTIA * ((2 * Math.PI) / 86164) + orbitSpin(MOON_NOW_KM);
/** Length of Earth's day, hours, when the Moon was this far off. What Earth loses in spin the Moon gains; the Sun's part is left out. */
export const dayHours = (km: number): number => {
  const spins = (TOTAL - orbitSpin(km)) / INERTIA / (2 * Math.PI);
  return 24 * ((1 / 86164) / spins);
};
/** Days for one trip round Earth. */
export const monthDays = (km: number): number => (2 * Math.PI * Math.sqrt((km * 1000) ** 3 / (G * (EARTH + MOON)))) / 86400;
/** How many times wider the Moon looks than now, from the side of Earth facing it. */
export const timesWider = (km: number): number => Math.asin(1737.4 / (km - 6371)) / Math.asin(1737.4 / (MOON_NOW_KM - 6371));
