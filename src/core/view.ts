/** Camera poses as pure maths: where the eye is and which way it looks. */
import type { BodyId } from '../data/bodies';
import { BODY } from '../data/bodies';
import type { ExoSystem } from '../data/exoplanets';
import { EXO_SYSTEMS } from '../data/exoplanets';
import type { Spin } from './ephemeris';
import { position, spin } from './ephemeris';
import { exoOrigin, exoPlanetOffset, exoSpin } from './exo';
import { GAL_AXES_WORLD } from './frames';
import type { LocalFrame } from './observer';
import { altAz, altAzToWorld, localFrame } from './observer';
import { DEG } from './units';
import type { Vec3 } from './vec';
import { add, addScaled, cross, dist, dot, len, lerp, norm, perpendicular, scale, sub } from './vec';

export type TargetRef =
  | { kind: 'body'; id: BodyId }
  /** A point part-way from one body to another. */
  | { kind: 'between'; a: BodyId; b: BodyId; t: number }
  | {
    kind: 'point'; name: string; pos: Vec3; /** Closest sensible approach, AU. */ min: number;
    /** What it is, for the information panel. */
    note?: string;
    /** The best place to look at it from. */
    arrive?: { dist: number; yaw: number; pitch: number };
  };
export type Site =
  | { kind: 'body'; body: BodyId; lat: number; lon: number; /** Stop the ground turning, at this time, so the sky holds still while the clock runs. */ spinAt?: number }
  | { kind: 'exo'; system: string; lat: number; lon: number };

export interface OrbitView {
  mode: 'orbit';
  target: TargetRef;
  yaw: number;
  pitch: number;
  dist: number;
  fov: number;
  pole?: 'ecliptic' | 'galactic';
  /** Measure yaw from the direction of the Sun, so the lighting stays put as time runs. */
  lockSun?: boolean;
}
export interface SurfaceView {
  mode: 'surface';
  site: Site;
  az: number;
  alt: number;
  fov: number;
  /** Keep this body centred. */
  track?: BodyId;
}
export type View = OrbitView | SurfaceView;

export interface Pose {
  eye: Vec3;
  forward: Vec3;
  up: Vec3;
  fov: number;
  /** Size of the local neighbourhood in AU: sets flight speed near the ends of a trip. */
  scale: number;
}

export const exoSystem = (id: string): ExoSystem => {
  const s = EXO_SYSTEMS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown system ${id}`);
  return s;
};

export interface SiteState extends LocalFrame { eye: Vec3; radiusKm: number; spin: Spin }
export function siteState(site: Site, ms: number): SiteState {
  let centre: Vec3;
  let s: Spin;
  let radiusKm: number;
  if (site.kind === 'body') {
    centre = position(site.body, ms);
    s = spin(site.body, site.spinAt ?? ms);
    radiusKm = BODY[site.body].radiusKm;
  } else {
    const sys = exoSystem(site.system);
    centre = add(exoOrigin(sys), exoPlanetOffset(sys, sys.home, ms));
    s = exoSpin(sys, ms);
    radiusKm = sys.planets[sys.home]!.radius * 6371;
  }
  const f = localFrame(s, radiusKm, site.lat, site.lon, 0.002);
  return { ...f, eye: add(centre, f.offset), radiusKm, spin: s };
}

/** Look at a fixed point of the sky from Earth with a chosen way up. The sky does not turn with the hours. */
export function skyView(ms: number, dir: Vec3, up: Vec3, fov: number): SurfaceView {
  const d = norm(dir);
  const s = spin('earth', ms);
  // Stand where `up` is overhead and the target is on the horizon.
  const u = norm(addScaled(up, d, -dot(up, d)));
  const site: Site = {
    kind: 'body', body: 'earth', spinAt: ms,
    lat: Math.asin(Math.max(-1, Math.min(1, dot(u, s.pole)))) / DEG, lon: Math.atan2(dot(u, cross(s.pole, s.prime)), dot(u, s.prime)) / DEG,
  };
  return { mode: 'surface', site, ...altAz(siteState(site, ms), d), fov };
}

export type PositionOf = (t: TargetRef) => Vec3;

export function viewPose(v: View, ms: number, positionOf: PositionOf): Pose {
  if (v.mode === 'surface') {
    const s = siteState(v.site, ms);
    let { alt, az } = v;
    if (v.track) ({ alt, az } = altAz(s, sub(positionOf({ kind: 'body', id: v.track }), s.eye)));
    const forward = altAzToWorld(s, alt, az);
    return { eye: s.eye, forward, up: altAzToWorld(s, alt + 90, az), fov: v.fov, scale: s.radiusKm / 149597870.7 };
  }
  const centre = positionOf(v.target);
  const P = v.pole === 'galactic' ? GAL_AXES_WORLD[2] : ([0, 1, 0] as Vec3);
  let X: Vec3 = v.pole === 'galactic' ? GAL_AXES_WORLD[0] : [1, 0, 0];
  if (v.lockSun && len(centre) > 1e-9) X = norm(addScaled(scale(centre, -1), P, dot(centre, P)));
  const Y = cross(P, X);
  const cp = Math.cos(v.pitch);
  const out = addScaled(addScaled(scale(X, cp * Math.cos(v.yaw)), Y, cp * Math.sin(v.yaw)), P, Math.sin(v.pitch));
  const side = addScaled(scale(X, -Math.sin(v.yaw)), Y, Math.cos(v.yaw));
  return {
    eye: addScaled(centre, out, v.dist),
    forward: scale(out, -1),
    up: cross(out, side),
    fov: v.fov,
    scale: v.dist,
  };
}

/**
 * Fraction of the way along a trip of length L at time t in 0..1. Speed grows
 * exponentially away from the start and shrinks the same way at the end, so a trip
 * from the ground to outside the galaxy passes every scale at an even pace.
 */
export function tripFraction(t: number, L: number, scaleA: number, scaleB: number): number {
  if (L <= 0 || t >= 1) return 1;
  if (t <= 0) return 0;
  const kA = Math.log1p(L / 2 / scaleA);
  const kB = Math.log1p(L / 2 / scaleB);
  // Split the time by how many e-foldings each half needs.
  const m = kA / (kA + kB);
  return t < m
    ? (scaleA * Math.expm1((t / m) * kA)) / L
    : 1 - (scaleB * Math.expm1(((1 - t) / (1 - m)) * kB)) / L;
}
export const ease = (t: number): number => t * t * t * (t * (6 * t - 15) + 10);

/** Comfortable trip time in seconds: longer when more orders of magnitude are crossed. */
export function tripSeconds(a: Pose, b: Pose): number {
  const L = dist(a.eye, b.eye);
  const folds = Math.log1p(L / 2 / a.scale) + Math.log1p(L / 2 / b.scale);
  return Math.min(11, 1.4 + 0.24 * folds);
}
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const s = ease(Math.min(1, Math.max(0, t)));
  const f = tripFraction(s, dist(a.eye, b.eye), a.scale, b.scale);
  let forward = lerp(a.forward, b.forward, s);
  // Nearly opposite directions: go round the side instead of through zero.
  if (len(forward) < 0.2) forward = add(forward, scale(perpendicular(a.forward), 0.5));
  forward = norm(forward);
  let up = lerp(a.up, b.up, s);
  up = norm(addScaled(up, forward, -dot(up, forward)));
  if (len(up) === 0) up = perpendicular(forward);
  return {
    // Measuring from the nearer end keeps full precision at both.
    eye: f < 0.5 ? lerp(a.eye, b.eye, f) : lerp(b.eye, a.eye, 1 - f),
    forward, up,
    fov: a.fov + (b.fov - a.fov) * s,
    scale: Math.exp(Math.log(a.scale) * (1 - s) + Math.log(b.scale) * s),
  };
}
export const deg = (d: number): number => d * DEG;
