import type { BodyId } from '../data/bodies';
import { BODY } from '../data/bodies';
import type { Spin } from './ephemeris';
import { position, spin } from './ephemeris';
import { DEG, kmToAu } from './units';
import type { Vec3 } from './vec';
import { add, addScaled, cross, dot, norm, scale } from './vec';

/** Local axes at a point on a body's surface, in world coordinates. */
export interface LocalFrame {
  /** Centre-relative position in AU. */
  offset: Vec3;
  up: Vec3;
  north: Vec3;
  east: Vec3;
}

export function surfaceNormal(s: Spin, latDeg: number, lonDeg: number): Vec3 {
  const east90 = cross(s.pole, s.prime);
  const eq = addScaled(scale(s.prime, Math.cos(lonDeg * DEG)), east90, Math.sin(lonDeg * DEG));
  return addScaled(scale(eq, Math.cos(latDeg * DEG)), s.pole, Math.sin(latDeg * DEG));
}

export function localFrame(s: Spin, radiusKm: number, latDeg: number, lonDeg: number, heightKm = 0): LocalFrame {
  const lat = Math.max(-89.999, Math.min(89.999, latDeg)); // keep "north" defined at the poles
  const up = surfaceNormal(s, lat, lonDeg);
  const east = norm(cross(s.pole, up));
  return { offset: scale(up, kmToAu(radiusKm + heightKm)), up, east, north: cross(up, east) };
}

export function bodyFrame(id: BodyId, ms: number, latDeg: number, lonDeg: number): LocalFrame & { origin: Vec3 } {
  const f = localFrame(spin(id, ms), BODY[id].radiusKm, latDeg, lonDeg);
  return { ...f, origin: add(position(id, ms), f.offset) };
}

/** Altitude and azimuth (degrees, azimuth from north through east) of a world direction. */
export function altAz(f: LocalFrame, dir: Vec3): { alt: number; az: number } {
  const d = norm(dir);
  return {
    alt: Math.asin(Math.max(-1, Math.min(1, dot(d, f.up)))) / DEG,
    az: (Math.atan2(dot(d, f.east), dot(d, f.north)) / DEG + 360) % 360,
  };
}
export function altAzToWorld(f: LocalFrame, altDeg: number, azDeg: number): Vec3 {
  const ca = Math.cos(altDeg * DEG);
  const h = addScaled(scale(f.north, Math.cos(azDeg * DEG)), f.east, Math.sin(azDeg * DEG));
  return addScaled(scale(h, ca), f.up, Math.sin(altDeg * DEG));
}
