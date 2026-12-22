import { AU_PER_PC } from './units';
import type { Vec3 } from './vec';

/** HYG writes 100000 pc when a star has no usable parallax. */
export const UNKNOWN_DISTANCE_PC = 90000;
export const SUN_ABS_MAG = 4.83;
export const NAKED_EYE_LIMIT = 6.5;

export interface StarCatalog {
  count: number;
  /** pc, world frame, 3 per star. Sorted brightest first as seen from Earth. */
  position: Float32Array;
  absMag: Float32Array;
  bv: Float32Array;
  /** pc per year, 3 per star, for the brightest stars only (every one the naked eye can see). */
  velocity: Float32Array;
  /** Years from now at which `starPos` gives positions. Everything drawn from the catalogue follows it. */
  years: number;
}
export interface ConstellationInfo {
  id: string;
  name: string;
  english: string;
  lines: number[][];
}
export interface NamedStar {
  index: number;
  name: string;
  con: string;
  spectrum: string;
  proper: boolean;
}
export interface CatalogMeta {
  count: number;
  nakedEye: number;
  constellations: ConstellationInfo[];
  named: NamedStar[];
}

export function decodeStars(buf: ArrayBuffer, velocities?: ArrayBuffer): StarCatalog {
  if (buf.byteLength % 16) throw new Error('stars.bin is truncated');
  const count = buf.byteLength / 16;
  const dv = new DataView(buf);
  const position = new Float32Array(count * 3);
  const absMag = new Float32Array(count);
  const bv = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const o = i * 16;
    position[i * 3] = dv.getFloat32(o, true);
    position[i * 3 + 1] = dv.getFloat32(o + 4, true);
    position[i * 3 + 2] = dv.getFloat32(o + 8, true);
    absMag[i] = dv.getInt16(o + 12, true) / 1000;
    bv[i] = dv.getInt16(o + 14, true) / 1000;
  }
  return { count, position, absMag, bv, velocity: velocities ? new Float32Array(velocities) : new Float32Array(0), years: 0 };
}
export function decodeMeta(raw: {
  count: number; nakedEye: number; constellations: ConstellationInfo[];
  named: [number, string, string, string, number][];
}): CatalogMeta {
  return {
    ...raw,
    named: raw.named.map(([index, name, con, spectrum, proper]) => ({ index, name, con, spectrum, proper: proper === 1 })),
  };
}

export const apparentMag = (absMag: number, distPc: number): number => absMag + 5 * Math.log10(distPc / 10);
const coord = (c: StarCatalog, k: number, years = c.years): number => c.position[k]! + (years === 0 ? 0 : (c.velocity[k] ?? 0) * years);
/** Where a star is, pc: at the catalogue's current `years` unless told otherwise. */
export const starPos = (c: StarCatalog, i: number, years?: number): Vec3 => [coord(c, i * 3, years), coord(c, i * 3 + 1, years), coord(c, i * 3 + 2, years)];
export const starDistPc = (c: StarCatalog, i: number): number =>
  Math.hypot(coord(c, i * 3), coord(c, i * 3 + 1), coord(c, i * 3 + 2));
export const hasDistance = (c: StarCatalog, i: number): boolean => starDistPc(c, i) < UNKNOWN_DISTANCE_PC;

/** Magnitude of a catalogue star from a viewpoint in pc (world frame). */
export function magFrom(c: StarCatalog, i: number, eye: Vec3): number {
  const [x, y, z] = starPos(c, i);
  return apparentMag(c.absMag[i]!, Math.hypot(x - eye[0], y - eye[1], z - eye[2]));
}

/** Naked-eye star counts by distance from the Sun. */
export function distanceCensus(c: StarCatalog, limitMag: number, withinPc: number) {
  let visible = 0;
  let within = 0;
  let unknown = 0;
  let farthest = 0;
  for (let i = 0; i < c.count; i++) {
    const d = starDistPc(c, i);
    if (apparentMag(c.absMag[i]!, d) > limitMag) continue;
    visible++;
    if (d >= UNKNOWN_DISTANCE_PC) unknown++;
    else {
      if (d <= withinPc) within++;
      if (d > farthest) farthest = d;
    }
  }
  return { visible, within, unknown, farthest };
}

/** Star temperature from B-V colour (Ballesteros 2012). */
export const bvToKelvin = (bv: number): number => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));

/** Approximate linear-light colour of a black body, brightest channel = 1 (Tanner Helland fit). */
export function kelvinToRgb(kelvin: number): Vec3 {
  const t = Math.max(1000, Math.min(40000, kelvin)) / 100;
  const c = (v: number) => Math.max(0, Math.min(255, v)) / 255;
  const r = t <= 66 ? 1 : c(329.698727446 * (t - 60) ** -0.1332047592);
  const g = t <= 66 ? c(99.4708025861 * Math.log(t) - 161.1195681661) : c(288.1221695283 * (t - 60) ** -0.0755148492);
  const bl = t >= 66 ? 1 : t <= 19 ? 0 : c(138.5177312231 * Math.log(t - 10) - 305.0447927307);
  const m = Math.max(r, g, bl);
  return [(r / m) ** 2.2, (g / m) ** 2.2, (bl / m) ** 2.2];
}

/** Magnitude of the Sun from a distance. */
export const sunMagFrom = (au: number): number => apparentMag(SUN_ABS_MAG, au / AU_PER_PC);

/** Rough stellar radius in km from brightness and colour (Stefan-Boltzmann with a standard bolometric correction). */
export function starRadiusKm(absMag: number, bv: number): number {
  const T = bvToKelvin(bv);
  const x = Math.log10(T) - 4;
  const bc = -8.499 * x ** 4 + 13.421 * x ** 3 - 8.131 * x ** 2 - 3.901 * x - 0.438;
  const L = 10 ** (-0.4 * (absMag + bc - 4.74));
  return 695700 * Math.sqrt(L) * (5772 / T) ** 2;
}
