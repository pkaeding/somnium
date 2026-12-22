/**
 * Frame conversions. The world frame is J2000 ecliptic with three.js' Y up:
 *   world = (ecl.x, ecl.z, -ecl.y)
 * so the ecliptic is the XZ plane and world +Y is the ecliptic north pole.
 */
import type { Vec3 } from './vec';
import { AU_PER_KPC, DEG } from './units';

const EPS = 23.4392911 * DEG;
const CE = Math.cos(EPS);
const SE = Math.sin(EPS);

export const eclToWorld = (v: Vec3): Vec3 => [v[0], v[2], -v[1]];
export const worldToEcl = (w: Vec3): Vec3 => [w[0], -w[2], w[1]];
export const eqjToWorld = (v: Vec3): Vec3 => [v[0], -SE * v[1] + CE * v[2], -(CE * v[1] + SE * v[2])];
export function worldToEqj(w: Vec3): Vec3 {
  const ey = -w[2];
  const ez = w[1];
  return [w[0], CE * ey - SE * ez, SE * ey + CE * ez];
}

/** Unit world vector for J2000 right ascension / declination in degrees. */
export function raDecToWorld(raDeg: number, decDeg: number): Vec3 {
  const cd = Math.cos(decDeg * DEG);
  return eqjToWorld([cd * Math.cos(raDeg * DEG), cd * Math.sin(raDeg * DEG), Math.sin(decDeg * DEG)]);
}
export function worldToRaDec(w: Vec3): { ra: number; dec: number } {
  const [x, y, z] = worldToEqj(w);
  return { ra: ((Math.atan2(y, x) / DEG) + 360) % 360, dec: Math.atan2(z, Math.hypot(x, y)) / DEG };
}

// IAU 1958 galactic frame in J2000 equatorial coordinates (Hipparcos vol. 1, eq. 1.5.11).
// Rows are the galactic axes: toward the centre, toward l=90, toward the north galactic pole.
const G: readonly Vec3[] = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];
export const GAL_AXES_WORLD: readonly [Vec3, Vec3, Vec3] = [eqjToWorld(G[0]!), eqjToWorld(G[1]!), eqjToWorld(G[2]!)];

export function galToWorld(g: Vec3): Vec3 {
  const [a, b, c] = GAL_AXES_WORLD;
  return [
    a[0] * g[0] + b[0] * g[1] + c[0] * g[2],
    a[1] * g[0] + b[1] * g[1] + c[1] * g[2],
    a[2] * g[0] + b[2] * g[1] + c[2] * g[2],
  ];
}
export function worldToGal(w: Vec3): Vec3 {
  const [a, b, c] = GAL_AXES_WORLD;
  return [
    a[0] * w[0] + a[1] * w[1] + a[2] * w[2],
    b[0] * w[0] + b[1] * w[1] + b[2] * w[2],
    c[0] * w[0] + c[1] * w[1] + c[2] * w[2],
  ];
}
export function lbToWorld(lDeg: number, bDeg: number): Vec3 {
  const cb = Math.cos(bDeg * DEG);
  return galToWorld([cb * Math.cos(lDeg * DEG), cb * Math.sin(lDeg * DEG), Math.sin(bDeg * DEG)]);
}

/** Sun's place in the galaxy (kpc), in the galactocentric frame used by core/galaxy. */
export const SUN_GC: Vec3 = [-8.2, 0, 0.02];

/** World position (AU from the Sun) to galactocentric kpc: x sunward-to-centre, z to the NGP. */
export function worldToGalactocentric(w: Vec3): Vec3 {
  const g = worldToGal(w);
  return [g[0] / AU_PER_KPC + SUN_GC[0], g[1] / AU_PER_KPC, g[2] / AU_PER_KPC + SUN_GC[2]];
}
export function galactocentricToWorld(k: Vec3): Vec3 {
  return galToWorld([(k[0] - SUN_GC[0]) * AU_PER_KPC, k[1] * AU_PER_KPC, (k[2] - SUN_GC[2]) * AU_PER_KPC]);
}
