import * as A from 'astronomy-engine';
import type { BodyId } from '../data/bodies';
import { BODY } from '../data/bodies';
import { j2000Days } from './clock';
import { eqjToWorld } from './frames';
import type { Orbit } from './kepler';
import { GM_SUN, orbitFromState } from './kepler';
import { KM_PER_AU, DEG } from './units';
import type { Vec3 } from './vec';
import { add, addScaled, cross, norm, scale, sub } from './vec';

const ENGINE: Partial<Record<BodyId, A.Body>> = {
  sun: A.Body.Sun, mercury: A.Body.Mercury, venus: A.Body.Venus, earth: A.Body.Earth, moon: A.Body.Moon,
  mars: A.Body.Mars, jupiter: A.Body.Jupiter, saturn: A.Body.Saturn, uranus: A.Body.Uranus,
  neptune: A.Body.Neptune, pluto: A.Body.Pluto,
};
const GALILEAN = ['io', 'europa', 'ganymede', 'callisto'] as const;

/**
 * Moons without a precise theory here: circular, in the parent's equator.
 * Distances and periods are real. Phases are arbitrary except Charon, which is
 * locked over Pluto's prime meridian by definition.
 */
const SIMPLE_MOONS: Partial<Record<BodyId, { aKm: number; periodDays: number; phase: number }>> = {
  phobos: { aKm: 9376, periodDays: 0.31891023, phase: 1.1 },
  deimos: { aKm: 23463.2, periodDays: 1.263, phase: 3.9 },
  titan: { aKm: 1221870, periodDays: 15.945, phase: 2.4 },
};
const CHARON_KM = 19591;

const vec = (v: { x: number; y: number; z: number }): Vec3 => eqjToWorld([v.x, v.y, v.z]);

export interface Spin {
  /** Unit vector along the rotation axis (right-hand rule; for Pluto this is the "south" of older texts). */
  pole: Vec3;
  /** Where longitude 0 on the equator points. */
  prime: Vec3;
}

/** Orientation of a body in world axes. */
export function spin(id: BodyId, ms: number): Spin {
  const parent = BODY[id].parent;
  const engine = ENGINE[id];
  if (id === 'earth') {
    // The IAU rotation formula for Earth is only good to about a degree, enough to miss
    // an eclipse track. Sidereal time in the true equator of date is exact.
    const date = new Date(ms);
    const rot = A.Rotation_EQD_EQJ(date);
    const toWorld = (x: number, y: number, z: number) =>
      vec(A.RotateVector(rot, new A.Vector(x, y, z, A.MakeTime(date))));
    const gast = A.SiderealTime(date) * 15 * DEG;
    return { pole: toWorld(0, 0, 1), prime: toWorld(Math.cos(gast), Math.sin(gast), 0) };
  }
  if (engine !== undefined) {
    const ax = A.RotationAxis(engine, new Date(ms));
    const pole = eqjToWorld([ax.north.x, ax.north.y, ax.north.z]);
    // IAU convention: W is measured along the equator from the node at RA = pole RA + 90 degrees.
    const ra = ax.ra * 15 * DEG;
    const node = eqjToWorld([-Math.sin(ra), Math.cos(ra), 0]);
    const w = (ax.spin % 360) * DEG;
    return { pole, prime: norm(addScaled(scale(node, Math.cos(w)), cross(pole, node), Math.sin(w))) };
  }
  // Every other moon here is tidally locked: longitude 0 faces the parent.
  const pole = spin(parent!, ms).pole;
  const toParent = norm(scale(moonOffset(id, ms), -1));
  return { pole, prime: norm(cross(cross(pole, toParent), pole)) };
}

/** Offset of a moon from its parent, world AU. */
export function moonOffset(id: BodyId, ms: number): Vec3 {
  const date = new Date(ms);
  if (id === 'moon') return vec(A.GeoMoon(date));
  const g = GALILEAN.indexOf(id as (typeof GALILEAN)[number]);
  if (g >= 0) return vec(A.JupiterMoons(date)[GALILEAN[g]!]);
  const { pole, prime } = spin(BODY[id].parent!, ms);
  if (id === 'charon') return scale(prime, CHARON_KM / KM_PER_AU);
  const m = SIMPLE_MOONS[id];
  if (!m) throw new Error(`no ephemeris for ${id}`);
  const node = norm(cross([0, 1, 0], pole));
  const a = m.phase + (2 * Math.PI * j2000Days(ms)) / m.periodDays;
  return scale(addScaled(scale(node, Math.cos(a)), cross(pole, node), Math.sin(a)), m.aKm / KM_PER_AU);
}

/** Heliocentric world position in AU. Geometric: light travel time is not applied. */
export function position(id: BodyId, ms: number): Vec3 {
  if (id === 'sun') return [0, 0, 0];
  const parent = BODY[id].parent;
  if (parent) return add(position(parent, ms), moonOffset(id, ms));
  return vec(A.HelioVector(ENGINE[id]!, new Date(ms)));
}

/** Position and velocity (AU, AU/day) about the Sun, or about the parent for moons. */
export function relativeState(id: BodyId, ms: number): { r: Vec3; v: Vec3 } {
  if (!BODY[id].parent) {
    const s = A.HelioState(ENGINE[id]!, new Date(ms));
    return { r: vec(s), v: eqjToWorld([s.vx, s.vy, s.vz]) };
  }
  const h = 60000;
  const v = scale(sub(moonOffset(id, ms + h), moonOffset(id, ms - h)), 86400000 / (2 * h));
  return { r: moonOffset(id, ms), v };
}

/** The Kepler ellipse a body is following right now, about the Sun or its parent. */
export function osculatingOrbit(id: BodyId, ms: number): Orbit {
  const { r, v } = relativeState(id, ms);
  const parent = BODY[id].parent;
  const toAuDay = 86400 ** 2 / KM_PER_AU ** 3;
  const gm = parent ? (BODY[parent].gm + BODY[id].gm) * toAuDay : GM_SUN + BODY[id].gm * toAuDay;
  return orbitFromState(r, v, gm, j2000Days(ms));
}
