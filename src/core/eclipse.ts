import * as A from 'astronomy-engine';
import { position } from './ephemeris';
import { BODY } from '../data/bodies';
import { orbitNormal } from './kepler';
import { osculatingOrbit } from './ephemeris';
import { DEG, kmToAu } from './units';
import type { Vec3 } from './vec';
import { dot, len, norm, sub } from './vec';

/** Shadow cone of a sphere lit by the Sun. Lengths in AU. */
export interface ShadowCone {
  apex: Vec3;
  /** Unit direction away from the Sun. */
  axis: Vec3;
  occluder: Vec3;
  /** Distance from the occluder at which the full shadow tapers to a point. */
  umbraLength: number;
  /** Radii at distance d behind the occluder. A negative umbra radius means an annular ("ring") eclipse. */
  umbraAt(d: number): number;
  penumbraAt(d: number): number;
}

export function shadowCone(occluder: Vec3, radius: number, sunRadius = kmToAu(BODY.sun.radiusKm)): ShadowCone {
  const D = len(occluder);
  const axis = norm(occluder);
  const umbraLength = (radius * D) / (sunRadius - radius);
  return {
    axis, occluder, umbraLength,
    apex: [occluder[0] + axis[0] * umbraLength, occluder[1] + axis[1] * umbraLength, occluder[2] + axis[2] * umbraLength],
    umbraAt: (d) => radius * (1 - d / umbraLength),
    penumbraAt: (d) => radius + (d * (sunRadius + radius)) / D,
  };
}

/** Area fraction of a disc of radius a covered by a disc of radius b with centres c apart. */
export function discOverlap(a: number, b: number, c: number): number {
  if (c >= a + b) return 0;
  if (c <= Math.abs(a - b)) return b >= a ? 1 : (b * b) / (a * a);
  const x = (c * c + a * a - b * b) / (2 * c);
  const y = Math.sqrt(Math.max(0, a * a - x * x));
  const area = a * a * Math.acos(x / a) + b * b * Math.acos((c - x) / b) - c * y;
  return area / (Math.PI * a * a);
}

/** Fraction of the Sun's disc hidden by a sphere, seen from a point. */
export function sunCovered(from: Vec3, occluder: Vec3, radius: number): number {
  const toSun: Vec3 = [-from[0], -from[1], -from[2]];
  const toOcc = sub(occluder, from);
  const ds = len(toSun);
  const dOcc = len(toOcc);
  if (dOcc >= ds) return 0;
  const sep = Math.acos(Math.max(-1, Math.min(1, dot(toSun, toOcc) / (ds * dOcc))));
  return discOverlap(Math.asin(kmToAu(BODY.sun.radiusKm) / ds), Math.asin(Math.min(1, radius / dOcc)), sep);
}

export type SolarKind = 'partial' | 'annular' | 'total';
export type LunarKind = 'penumbral' | 'partial' | 'total';
export interface EclipseEvent {
  type: 'solar' | 'lunar';
  kind: SolarKind | LunarKind;
  peak: number;
  /** Where on Earth greatest eclipse falls (total and annular solar only). */
  lat?: number;
  lon?: number;
}

function fromSolar(e: A.GlobalSolarEclipseInfo): EclipseEvent {
  return { type: 'solar', kind: e.kind as SolarKind, peak: e.peak.date.getTime(), lat: e.latitude, lon: e.longitude };
}
export function nextSolarEclipse(afterMs: number): EclipseEvent {
  return fromSolar(A.SearchGlobalSolarEclipse(new Date(afterMs)));
}
export function nextLunarEclipse(afterMs: number): EclipseEvent {
  const e = A.SearchLunarEclipse(new Date(afterMs));
  return { type: 'lunar', kind: e.kind as LunarKind, peak: e.peak.date.getTime() };
}
/** Latest eclipse of a type before a time. The engine only searches forward, so step back and walk up. */
export function previousEclipse(type: 'solar' | 'lunar', beforeMs: number): EclipseEvent {
  const next = type === 'solar' ? nextSolarEclipse : nextLunarEclipse;
  let e = next(beforeMs - 250 * 86400000);
  for (;;) {
    const n = next(e.peak + 10 * 86400000);
    if (n.peak >= beforeMs) return e;
    e = n;
  }
}

/** Moon's angle above (+) or below (-) the plane of Earth's orbit, degrees. */
export function moonEclipticLatitude(ms: number): number {
  const m = sub(position('moon', ms), position('earth', ms));
  return Math.asin(m[1] / len(m)) / DEG;
}
/** Tilt of the Moon's orbit to the ecliptic, degrees. */
export const moonOrbitTilt = (ms: number): number => Math.acos(orbitNormal(osculatingOrbit('moon', ms))[1]) / DEG;
/** Phase angle: 0 new, 90 first quarter, 180 full, 270 last quarter. */
export const moonPhase = (ms: number): number => A.MoonPhase(new Date(ms));
