/** Where the northern and southern lights are. Pure: no drawing. */
import { surfaceNormal } from './observer';
import type { Spin } from './ephemeris';
import { DEG } from './units';
import { addScaled, cross, dot, norm, scale, type Vec3 } from './vec';

/** North end of Earth's magnetic axis (World Magnetic Model 2025, dipole part). */
export const MAG_POLE = { lat: 80.8, lon: -72.8 };
const unit = (lat: number, lon: number): Vec3 => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)];

/**
 * Earth is not a perfect bar magnet. How many degrees too high a bar magnet puts the magnetic latitude,
 * every 15 degrees round the axis starting from the side of the geographic pole: north, then south.
 * Found by following field lines through the full 2025 field model (IGRF-14) from latitudes 52 to 64.
 * Good to about 2 degrees in the north and 4 in the south, less good nearer the equator.
 */
const BEND = [
  [-5.5, -4.2, -2.5, -0.8, 0.4, 1.0, 1.1, 0.8, 0.2, -0.3, -0.6, -0.0, 1.4, 3.3, 4.9, 5.8, 5.9, 5.3, 3.9, 1.8, -0.5, -2.9, -4.7, -5.6],
  [5.1, 4.4, 2.9, 1.1, -0.5, -1.9, -3.0, -3.8, -4.3, -4.4, -4.3, -4.1, -3.8, -3.6, -3.1, -2.3, -1.4, -0.5, 0.2, 0.9, 1.7, 3.0, 4.3, 5.1],
] as const;
export const bendTable = (south: boolean): readonly number[] => BEND[south ? 1 : 0]!;
/** Axes fixed to the ground: z along the magnetic pole of that half, x on the side of the geographic pole. */
function groundAxes(pole: Vec3, mag: Vec3, south: boolean): readonly [Vec3, Vec3, Vec3] {
  const z = south ? scale(mag, -1) : mag;
  const p = south ? scale(pole, -1) : pole;
  const x = norm(addScaled(p, z, -dot(p, z)));
  return [x, cross(z, x), z];
}
/** Latitude measured from the magnetic pole, following the real, slightly lopsided field. */
export function magneticLatitude(lat: number, lon: number): number {
  const u = unit(lat, lon);
  const mag = unit(MAG_POLE.lat, MAG_POLE.lon);
  const plain = Math.asin(Math.max(-1, Math.min(1, dot(u, mag)))) / DEG;
  const south = plain < 0;
  const [x, y] = groundAxes([0, 0, 1], mag, south);
  const a = ((Math.atan2(dot(u, y), dot(u, x)) / DEG + 360) % 360) / 15;
  const t = bendTable(south);
  const i = Math.floor(a) % 24;
  // The correction loses its meaning right at the pole.
  const bend = (t[i]! + (t[(i + 1) % 24]! - t[i]!) * (a - Math.floor(a))) * Math.min(1, (90 - Math.abs(plain)) / 15);
  return plain - bend * (south ? -1 : 1);
}
/** Magnetic latitude the lights reach down to around midnight, for an activity index of 0 to 9 (NOAA's rule of thumb). */
export const auroraEdge = (kp: number): number => 66 - 2 * kp;
/** Farther than this many degrees from the edge, even the top of the lights is below or lost at the horizon. */
export const AURORA_REACH = 9;
/** Activity needed at a magnetic latitude for the lights to come overhead, and to show low in the sky. */
export function activityNeeded(magLat: number): { overhead: number; low: number } {
  const m = Math.abs(magLat);
  return { overhead: Math.max(0, (66 - m) / 2), low: Math.max(0, (66 - AURORA_REACH - m) / 2) };
}
export const stormName = (kp: number): string => (kp < 3 ? 'quiet' : kp < 5 ? 'lively' : ['minor storm', 'moderate storm', 'strong storm', 'severe storm', 'extreme storm'][Math.min(4, Math.floor(kp) - 5)]!);

/** Axes for the ring of light: z along the magnetic pole, x toward midnight. */
export function auroraAxes(s: Spin, toSun: Vec3, south: boolean): readonly [Vec3, Vec3, Vec3] {
  const m = surfaceNormal(s, MAG_POLE.lat, MAG_POLE.lon);
  const z = south ? scale(m, -1) : m;
  const x = norm(addScaled(scale(toSun, -1), z, dot(toSun, z)));
  return [x, cross(z, x), z];
}
/** Angle from the ground's own zero line round the axis to midnight, radians. */
export function midnightAngle(s: Spin, toSun: Vec3, south: boolean): number {
  const [x, y] = groundAxes(s.pole, surfaceNormal(s, MAG_POLE.lat, MAG_POLE.lon), south);
  const [m] = auroraAxes(s, toSun, south);
  return Math.atan2(dot(m, y), dot(m, x));
}
/** Compass bearing from a place to the nearer magnetic pole. */
export function poleBearing(lat: number, lon: number): number {
  const south = magneticLatitude(lat, lon) < 0;
  const p = south ? { lat: -MAG_POLE.lat, lon: MAG_POLE.lon + 180 } : MAG_POLE;
  const d = (p.lon - lon) * DEG;
  const y = Math.sin(d) * Math.cos(p.lat * DEG);
  const x = Math.cos(lat * DEG) * Math.sin(p.lat * DEG) - Math.sin(lat * DEG) * Math.cos(p.lat * DEG) * Math.cos(d);
  return (Math.atan2(y, x) / DEG + 360) % 360;
}
