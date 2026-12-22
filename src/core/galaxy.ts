/**
 * An analytic Milky Way in galactocentric kpc (Sun at x=-8.2, north pole +z).
 * Structure follows published values where they exist; brightness is tuned by eye.
 * These constants are also injected into the GLSL version, so they live here only.
 */
import { SUN_GC } from './frames';
import type { Vec3 } from './vec';

export const GALAXY = {
  /** Old disc: radial and vertical scale lengths. */
  DISC_R: 2.6, DISC_Z: 0.3,
  /** Young stars and gas hug the plane. */
  YOUNG_Z: 0.1, DUST_Z: 0.1, DUST_R: 4.0,
  DISC_EDGE: 15.0,
  /** Bar: half-length, width, height, and its angle to the Sun-centre line (near end at positive longitude). */
  BAR_X: 2.6, BAR_Y: 0.75, BAR_Z: 0.5, BAR_LUM: 2.4, BAR_ANGLE: 27 * (Math.PI / 180),
  /** Arm shape: tan(pitch), Gaussian half-width, how much brighter than the gaps. */
  ARM_TAN: Math.tan(12.5 * (Math.PI / 180)), ARM_W: 0.38, ARM_BOOST: 3.2,
  SUN_R: -SUN_GC[0], SUN_Z: SUN_GC[2],
} as const;

/** Radius at which each arm crosses the Sun's side of the galaxy (azimuth 180 degrees), kpc. */
export const ARMS = [
  { name: 'Scutum-Centaurus Arm', r: 5.0, strength: 1 },
  { name: 'Sagittarius-Carina Arm', r: 6.8, strength: 0.7 },
  { name: 'Perseus Arm', r: 9.9, strength: 1 },
  { name: 'Norma-Outer Arm', r: 13.0, strength: 0.6 },
] as const;
/** The Sun sits in this short spur between two major arms. */
export const LOCAL_ARM = { name: 'Orion Spur', r: 8.35, strength: 0.7, halfAngle: 0.55 } as const;

export const armRadius = (r180: number, phi: number): number => r180 * Math.exp((phi - Math.PI) * GALAXY.ARM_TAN);

/** 0..1 closeness to a spiral arm at galactocentric x,y. */
export function armStrength(x: number, y: number): number {
  const R = Math.hypot(x, y);
  if (R < 0.1) return 0;
  const phi = Math.atan2(y, x);
  // Unwind the log spiral: along an arm, u is constant modulo one full turn.
  const u = Math.log(R) - (phi - Math.PI) * GALAXY.ARM_TAN;
  const turn = 2 * Math.PI * GALAXY.ARM_TAN;
  const near = (r180: number, wrap: boolean) => {
    let d = u - Math.log(r180);
    if (wrap) d -= turn * Math.round(d / turn);
    const s = (d * R) / GALAXY.ARM_W;
    return Math.exp(-0.5 * s * s);
  };
  let best = 0;
  for (const a of ARMS) best = Math.max(best, a.strength * near(a.r, true));
  const dphi = Math.PI - Math.abs(phi); // angle from the Sun's azimuth
  // Continuous across phi = +-pi, unlike u itself.
  const phiSun = phi < 0 ? phi + 2 * Math.PI : phi;
  const du = Math.log(R) - (phiSun - Math.PI) * GALAXY.ARM_TAN - Math.log(LOCAL_ARM.r);
  const s = (du * R) / GALAXY.ARM_W;
  best = Math.max(best, LOCAL_ARM.strength * Math.exp(-0.5 * s * s) * Math.exp(-((dphi / LOCAL_ARM.halfAngle) ** 2)));
  return best * Math.min(1, Math.max(0, (R - 2.2) / 1.5));
}

export interface GalaxySample {
  /** Old, yellowish starlight. */
  old: number;
  /** Young blue starlight. */
  young: number;
  dust: number;
}

/** Smooth densities, arbitrary units. The shader adds noise on top. */
export function galaxyDensity(p: Vec3): GalaxySample {
  const R = Math.hypot(p[0], p[1]);
  const z = Math.abs(p[2]);
  const edge = 1 - smoothstep(GALAXY.DISC_EDGE - 3, GALAXY.DISC_EDGE + 1, R);
  const arm = armStrength(p[0], p[1]);
  const disc = Math.exp(-R / GALAXY.DISC_R) * edge;
  const c = Math.cos(GALAXY.BAR_ANGLE);
  const s = Math.sin(GALAXY.BAR_ANGLE);
  // The near end of the bar points sunward (-x) and toward positive longitude (+y).
  const along = (-p[0] * c + p[1] * s) / GALAXY.BAR_X;
  const across = (p[0] * s + p[1] * c) / GALAXY.BAR_Y;
  const q = Math.sqrt(along * along + across * across + (p[2] / GALAXY.BAR_Z) ** 2);
  const bar = Math.exp(-1.5 * q);
  const inner = smoothstep(1.5, 4, R);
  return {
    old: disc * Math.exp(-z / GALAXY.DISC_Z) * (1 + 0.6 * arm) + GALAXY.BAR_LUM * bar,
    young: disc * Math.exp(-z / GALAXY.YOUNG_Z) * inner * (0.15 + GALAXY.ARM_BOOST * arm),
    dust: Math.exp(-R / GALAXY.DUST_R) * edge * Math.exp(-z / GALAXY.DUST_Z) * (0.35 + 0.65 * inner) * (0.45 + arm),
  };
}
function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Small seeded generator (mulberry32) so the modelled stars are the same every visit. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw star positions (galactocentric kpc) from the density model. */
export function sampleGalaxy(n: number, seed = 1): { position: Float32Array; young: Float32Array } {
  const rand = rng(seed);
  const position = new Float32Array(n * 3);
  const young = new Float32Array(n);
  const laplace = (h: number) => (rand() < 0.5 ? -1 : 1) * -Math.log(1 - rand()) * h;
  for (let i = 0; i < n;) {
    let p: Vec3;
    const inBar = rand() < 0.22;
    if (inBar) {
      // Radius for density exp(-1.5q) q^2 is Gamma(3)
      const q = -Math.log((1 - rand()) * (1 - rand()) * (1 - rand())) / 1.5;
      const ct = 2 * rand() - 1;
      const st = Math.sqrt(1 - ct * ct);
      const f = 2 * Math.PI * rand();
      const a = q * st * Math.cos(f) * GALAXY.BAR_X;
      const b = q * st * Math.sin(f) * GALAXY.BAR_Y;
      const c = Math.cos(GALAXY.BAR_ANGLE);
      const s = Math.sin(GALAXY.BAR_ANGLE);
      p = [-a * c + b * s, a * s + b * c, q * ct * GALAXY.BAR_Z];
      if (Math.hypot(p[0], p[1]) > 5) continue;
      young[i] = 0;
    } else {
      const R = -Math.log((1 - rand()) * (1 - rand())) * GALAXY.DISC_R * 1.25; // Gamma(2), a little extended
      if (R > GALAXY.DISC_EDGE) continue;
      const f = 2 * Math.PI * rand();
      const x = R * Math.cos(f);
      const y = R * Math.sin(f);
      const arm = armStrength(x, y);
      if (rand() > (0.25 + arm) / 1.25) continue;
      const isYoung = rand() < arm;
      p = [x, y, laplace(isYoung ? GALAXY.YOUNG_Z : GALAXY.DISC_Z)];
      young[i] = isYoung ? 1 : 0;
    }
    position.set(p, i * 3);
    i++;
  }
  return { position, young };
}
