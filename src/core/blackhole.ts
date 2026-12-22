/**
 * Light and matter near a non-spinning (Schwarzschild) black hole.
 * Lengths are in Schwarzschild radii (r_s) unless a name says otherwise.
 *
 * A photon's path lies in a plane. With u = r_s/r and phi the angle swept about
 * the hole, it obeys u'' = -u + 1.5 u^2, with u'^2 = 1/b^2 - u^2 + u^3 for impact
 * parameter b. Stepping in phi rather than distance makes near and far equally cheap.
 */
import { KM_PER_AU } from './units';

/** 2GM/c^2 for one solar mass. */
export const RS_KM_PER_SUN = 2.95325;
export const schwarzschildAu = (suns: number): number => (suns * RS_KM_PER_SUN) / KM_PER_AU;

/** Light can circle here, unstably. */
export const PHOTON_SPHERE = 1.5;
/** Innermost stable circular orbit: matter inside it falls straight in. */
export const ISCO = 3;
/** Light aimed closer than this never comes out, so it is also the shadow's radius from far away. */
export const CRITICAL_B = Math.sqrt(27) / 2;

/** Impact parameter of a ray leaving a hovering eye at distance D, at angle psi from the hole. */
export const impactParameter = (D: number, psi: number): number => (D * Math.sin(psi)) / Math.sqrt(1 - 1 / D);

/** Angular radius of the shadow for a hovering eye at distance D. Beyond 90 degrees inside the photon sphere. */
export function shadowAngle(D: number): number {
  const a = Math.asin(Math.min(1, (CRITICAL_B * Math.sqrt(1 - 1 / D)) / D));
  return D < PHOTON_SPHERE ? Math.PI - a : a;
}

/** One Runge-Kutta step of the path equation. The shader does exactly this. */
export function stepPhoton(u: number, v: number, h: number): [number, number] {
  const f = (x: number) => x * (1.5 * x - 1);
  const k1 = f(u);
  const k2 = f(u + 0.5 * h * v);
  const k3 = f(u + 0.5 * h * v + 0.25 * h * h * k1);
  const k4 = f(u + h * v + 0.5 * h * h * k2);
  return [u + h * v + ((h * h) / 6) * (k1 + k2 + k3), v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4)];
}

/**
 * Follow a ray from distance D (Infinity allowed) with impact parameter b.
 * Returns the angle swept about the hole by the time it has escaped, or null if swallowed.
 */
export function tracePhoton(b: number, D = Infinity, inbound = true, h = 0.02, maxSteps = 4000): number | null {
  let u = 1 / D;
  let v = Math.sqrt(Math.max(0, 1 / (b * b) - u * u + u ** 3)) * (inbound ? 1 : -1);
  let phi = 0;
  for (let i = 0; i < maxSteps; i++) {
    const [un, vn] = stepPhoton(u, v, h);
    if (!(un < 1)) return null;
    if (un <= 0) return phi + h * hermiteRoot(u, v * h, un, vn * h);
    u = un;
    v = vn;
    phi += h;
  }
  return null;
}
/** Where in 0..1 a cubic through two values and slopes crosses zero. */
function hermiteRoot(a: number, da: number, b: number, db: number): number {
  let t = a / (a - b);
  for (let i = 0; i < 4; i++) {
    const c2 = 3 * (b - a) - 2 * da - db;
    const c3 = 2 * (a - b) + da + db;
    t -= (a + t * (da + t * (c2 + t * c3))) / (da + t * (2 * c2 + 3 * t * c3));
  }
  return t;
}

/** Total bending of light passing at impact parameter b, radians, or null if swallowed. */
export function deflection(b: number, h?: number): number | null {
  const phi = tracePhoton(b, Infinity, true, h);
  return phi === null ? null : phi - Math.PI;
}
/** Einstein's result for light passing well clear. */
export const weakDeflection = (b: number): number => 2 / b;

/** Angular speed of a circular orbit, radians per r_s/c. */
export const orbitRate = (r: number): number => Math.sqrt(0.5 / r ** 3);
/** Time for one circular orbit as timed from far away, in seconds. */
export const orbitSeconds = (r: number, suns: number): number => ((2 * Math.PI) / orbitRate(r)) * ((suns * RS_KM_PER_SUN) / 299792.458);

/**
 * Observed over emitted frequency for gas on a circular orbit at r, seen from distance D.
 * `bz` is the photon's angular momentum about the disc's axis over its energy: positive
 * where the gas is coming toward you. Brightness goes as the fourth power.
 */
export const discShift = (r: number, bz: number, D = Infinity): number =>
  Math.sqrt(1 - 1.5 / r) / (Math.sqrt(1 - 1 / D) * (1 - orbitRate(r) * bz));
