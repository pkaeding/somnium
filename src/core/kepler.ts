import type { Vec3 } from './vec';
import { add, cross, dot, len, scale, sub } from './vec';

/** Sun's gravitational parameter, AU^3/day^2. */
export const GM_SUN = 0.0002959122082855911;

/** A Kepler orbit about its focus. P points at periapsis, Q 90 degrees ahead, both unit world vectors. */
export interface Orbit {
  a: number;
  e: number;
  P: Vec3;
  Q: Vec3;
  gm: number;
  /** Mean anomaly (rad) at `epoch` (days, any consistent origin). */
  M0: number;
  epoch: number;
}

export function solveKepler(M: number, e: number): number {
  const m = Math.atan2(Math.sin(M), Math.cos(M));
  // Starting at pi keeps Newton stable for comet-like eccentricities.
  let E = e < 0.8 ? m : m < 0 ? -Math.PI : Math.PI;
  for (let i = 0; i < 60; i++) {
    const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-13) break;
  }
  return E;
}

export const orbitPointE = (o: Orbit, E: number): Vec3 =>
  add(scale(o.P, o.a * (Math.cos(E) - o.e)), scale(o.Q, o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E)));

export const meanMotion = (o: Orbit): number => Math.sqrt(o.gm / (o.a * o.a * o.a));
export const orbitPeriod = (o: Orbit): number => (2 * Math.PI) / meanMotion(o);

export function orbitState(o: Orbit, t: number): { r: Vec3; v: Vec3 } {
  return orbitStateE(o, solveKepler(o.M0 + meanMotion(o) * (t - o.epoch), o.e));
}
export function orbitStateE(o: Orbit, E: number): { r: Vec3; v: Vec3 } {
  const Edot = meanMotion(o) / (1 - o.e * Math.cos(E));
  const v = add(
    scale(o.P, -o.a * Math.sin(E) * Edot),
    scale(o.Q, o.a * Math.sqrt(1 - o.e * o.e) * Math.cos(E) * Edot),
  );
  return { r: orbitPointE(o, E), v };
}
export const trueToEccentric = (nu: number, e: number): number =>
  2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2));

/** Orbit from classical ecliptic elements (radians), returned in world axes. */
export function orbitFromElements(
  el: { a: number; e: number; i: number; node: number; peri: number; M0: number; epoch: number },
  gm = GM_SUN,
): Orbit {
  const [cO, sO, ci, si, cw, sw] = [
    Math.cos(el.node), Math.sin(el.node), Math.cos(el.i), Math.sin(el.i), Math.cos(el.peri), Math.sin(el.peri),
  ];
  const w = (x: number, y: number, z: number): Vec3 => [x, z, -y];
  return {
    a: el.a, e: el.e, gm, M0: el.M0, epoch: el.epoch,
    P: w(cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si),
    Q: w(-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si),
  };
}

/** The osculating orbit through a state vector (bound orbits only). */
export function orbitFromState(r: Vec3, v: Vec3, gm: number, t = 0): Orbit {
  const rl = len(r);
  const h = cross(r, v);
  const eVec = sub(scale(cross(v, h), 1 / gm), scale(r, 1 / rl));
  const e = len(eVec);
  const a = 1 / (2 / rl - dot(v, v) / gm);
  const P = e > 1e-9 ? scale(eVec, 1 / e) : scale(r, 1 / rl);
  const Q = cross(scale(h, 1 / len(h)), P);
  const cosE = dot(r, P) / a + e;
  const sinE = dot(r, Q) / (a * Math.sqrt(1 - e * e));
  const E = Math.atan2(sinE, cosE);
  return { a, e, P, Q, gm, M0: E - e * Math.sin(E), epoch: t };
}

/** Unit normal of the orbit, in the direction of its angular momentum. */
export const orbitNormal = (o: Orbit): Vec3 => cross(o.P, o.Q);
