/** The expanding universe near us. Pure: no drawing. Distances in millions of light-years (Mly). */
import { raDecToWorld } from './frames';
import { dot, len, scale, sub, type Vec3 } from './vec';

export const MLY_PER_MPC = 3.26156;
/** Expansion rate used for the map, km/s per megaparsec. Measurements range from about 67 to 74. */
export const H0 = 70;
export const H0_MLY = H0 / MLY_PER_MPC;
const [MATTER, DARK] = [0.3, 0.7];
const GYR_PER_HUBBLE = 977.79 / H0;

/** Our own motion against the oldest light in the universe: 370 km/s toward this point (Planck 2018). */
const DRIFT = scale(raDecToWorld(167.94, -6.94), 369.8);
/** Speed away from us once our own motion is taken out. */
export const cosmicSpeed = (dir: Vec3, measured: number): number => measured + dot(dir, DRIFT);
export const mlyFromSpeed = (kms: number): number => kms / H0_MLY;

/** Age of the universe, billions of years, when it was `a` times its present size. */
export const ageAt = (a: number): number => (2 / (3 * Math.sqrt(DARK))) * GYR_PER_HUBBLE * Math.asinh(Math.sqrt(DARK / MATTER) * a ** 1.5);
/** Billions of years from now until then; negative for the past. */
export const yearsUntil = (a: number): number => ageAt(a) - ageAt(1);

export interface GalaxyMap { count: number; pos: Float32Array; /** log10 of brightness in Suns, infrared. */ lum: Float32Array }
/** Places from the packed survey: direction as measured, distance from speed. */
export function unpackGalaxies(buf: ArrayBuffer, maxMly = 850): GalaxyMap {
  const b = new Uint16Array(buf);
  const pos: number[] = [];
  const lum: number[] = [];
  for (let i = 0; i < b.length; i += 4) {
    const dir = raDecToWorld((b[i]! / 65535) * 360, (b[i + 1]! / 65535) * 180 - 90);
    const d = mlyFromSpeed(cosmicSpeed(dir, b[i + 2]! - 2000));
    // Nearby, galaxies' own motions swamp the expansion, and their speeds say little about distance.
    if (d < 20 || d > maxMly) continue;
    pos.push(...scale(dir, d));
    lum.push(0.4 * (3.28 - (b[i + 3]! / 1000 - 5 * Math.log10((d / MLY_PER_MPC) * 1e5))));
  }
  return { count: lum.length, pos: Float32Array.from(pos), lum: Float32Array.from(lum) };
}

export interface Cluster { id: string; name: string; pos: Vec3 }
/** Rich clusters: place on the sky and average measured speed, km/s. */
const CLUSTERS: [string, string, number, number, number][] = [
  ['virgo', 'Virgo Cluster', 187.7, 12.4, 1080],
  ['centaurus', 'Centaurus Cluster', 192.2, -41.3, 3420],
  ['perseus', 'Perseus Cluster', 49.95, 41.5, 5370],
  ['coma', 'Coma Cluster', 194.95, 27.98, 6925],
  ['hercules', 'Hercules Cluster of galaxies', 241.3, 17.75, 10970],
  ['shapley', 'Shapley Supercluster', 202.0, -31.5, 14390],
];
export const PLACES: readonly Cluster[] = [
  { id: 'home', name: 'Milky Way', pos: [0, 0, 0] },
  ...CLUSTERS.map(([id, name, ra, dec, v]) => { const dir = raDecToWorld(ra, dec); return { id, name, pos: scale(dir, mlyFromSpeed(cosmicSpeed(dir, v))) }; }),
];
export const place = (id: string): Cluster => PLACES.find((p) => p.id === id)!;
/** Where something at `p` is, seen from `centre`, when everything is `a` times as far apart as now. */
export const spread = (p: Vec3, centre: Vec3, a: number): Vec3 => { const d = scale(sub(p, centre), a); return [centre[0] + d[0], centre[1] + d[1], centre[2] + d[2]]; };
/** Speed two places draw apart at now, km/s. */
export const apartSpeed = (a: Vec3, b: Vec3): number => len(sub(a, b)) * H0_MLY;

/** Middle value of speed over distance: how much faster for each extra million light-years. */
export function medianRate(points: readonly (readonly [number, number])[], from = 0): number {
  const r = points.filter(([d]) => d >= from).map(([d, v]) => v / d).sort((x, y) => x - y);
  return r[Math.floor(r.length / 2)]!;
}
