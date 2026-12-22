/**
 * The next ten billion years of the Milky Way, Andromeda and their two biggest companions,
 * after Sawala et al. (2025): each galaxy is one soft ball of dark matter, slowed by friction inside its neighbours.
 * Kiloparsecs, km/s, Suns and millions of years.
 */
import { raDecToWorld, SUN_GC, worldToGal } from './frames';
import { rng } from './galaxy';
import { addScaled, type Vec3 } from './vec';

const G = 4.30092e-6;
/** One km/s in kpc per million years. */
const KMS = 1.0227e-3;
const SOFT = 20;
/** Closer than this, two galaxies are counted as merging. */
export const MERGE_KPC = 20;
export const SPAN = 10000;
export type Who = 'mw' | 'm31' | 'm33' | 'lmc';
export const WHO: readonly Who[] = ['mw', 'm31', 'm33', 'lmc'];

type Pm = readonly [best: number, error: number];
interface Row { id: Who; ra: number; dec: number; /** 10^10 Suns. */ mass: Pm; /** Distance modulus. */ mu: Pm; /** Microarcseconds a year. */ east: Pm; north: Pm; /** km/s away from us. */ away: Pm }
/** Extended Data Table 1 of the paper. */
const ROWS: readonly Row[] = [
  { id: 'mw', ra: 0, dec: 0, mass: [100, 20], mu: [0, 0], east: [0, 0], north: [0, 0], away: [0, 0] },
  { id: 'm31', ra: 10.6847, dec: 41.269, mass: [130, 40], mu: [24.407, 0.032], east: [48.9, 10.5], north: [-36.9, 8.1], away: [-301, 1] },
  { id: 'm33', ra: 23.4621, dec: 30.6602, mass: [30, 10], mu: [24.67, 0.07], east: [31, 19], north: [-29, 16], away: [-179.2, 1.8] },
  { id: 'lmc', ra: 80.8938, dec: -69.7561, mass: [15, 5], mu: [18.477, 0.026], east: [1910, 20], north: [229, 47], away: [262.2, 3.4] },
];
const SUN_V: Vec3 = [12.9, 245.6, 7.78];

/** Everything an orbit needs. State is [x, y, z, vx, vy, vz] for each galaxy. */
export interface Start { state: Float64Array; mass: number[]; conc: number[] }
/** Future 0 takes every measurement at its best value. Others shuffle each within its error, cut off at two sigma. */
export function start(seed: number): Start {
  const r = rng(seed * 7919 + 13);
  const bell = (): number => {
    if (!seed) return 0;
    for (;;) { const z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); if (Math.abs(z) <= 2) return z; }
  };
  const draw = ([best, error]: Pm): number => best + error * bell();
  const state = new Float64Array(24);
  const mass: number[] = [], conc: number[] = [];
  ROWS.forEach((g, i) => {
    mass.push(draw(g.mass) * 1e10);
    conc.push(draw([10, 2]));
    if (!i) return;
    const d = 10 ** (draw(g.mu) / 5 - 2);
    const out = worldToGal(raDecToWorld(g.ra, g.dec)), east = worldToGal(raDecToWorld(g.ra + 90, 0)), north = worldToGal(raDecToWorld(g.ra, g.dec + 90));
    // Microarcseconds a year at one kpc is 0.00474 km/s.
    const across = 0.00474047 * d;
    const v = addScaled(addScaled(addScaled(SUN_V, out, draw(g.away)), east, draw(g.east) * across), north, draw(g.north) * across);
    for (let k = 0; k < 3; k++) { state[i * 6 + k] = SUN_GC[k]! + out[k]! * d; state[i * 6 + 3 + k] = v[k]!; }
  });
  // Work about the shared centre of mass.
  const all = mass.reduce((a, b) => a + b, 0);
  for (let k = 0; k < 6; k++) {
    const mid = mass.reduce((s, m, i) => s + m * state[i * 6 + k]!, 0) / all;
    for (let i = 0; i < 4; i++) state[i * 6 + k]! -= mid;
  }
  return { state, mass, conc };
}

const erf = (x: number): number => {
  const t = 1 / (1 + 0.3275911 * x);
  return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
};
/** Radius inside which a halo has 200 times the critical density. */
const HUBBLE = 0.0674;
export const r200 = (mass: number): number => Math.cbrt((G * mass) / (100 * HUBBLE * HUBBLE));

interface Halo { m: number; rs: number; r200: number; rho: number; vmax: number; eps: number }
function halo(m: number, c: number): Halo {
  const R = r200(m), rs = R / c, f = Math.log(1 + c) - c / (1 + c);
  return { m, rs, r200: R, rho: m / (4 * Math.PI * rs ** 3 * f), vmax: Math.sqrt((G * m) / R) * Math.sqrt((0.2162 * c) / f), eps: rs >= 8 ? 2.2 * rs - 14 : 0.45 * rs };
}
/** Slowing of a satellite moving at v (km/s) at distance r inside a host, km/s per km/s per million years. */
function friction(sat: Halo, host: Halo, r: number, v: number): number {
  if (r >= host.r200 || v < 1) return 0;
  const log = Math.log(r / sat.eps);
  if (log <= 0) return 0;
  const x = r / host.rs, sigma = (host.vmax * 1.4393 * x ** 0.354) / (1 + 1.1756 * x ** 0.725);
  const rho = host.rho / (x * (1 + x) ** 2), X = v / (Math.SQRT2 * sigma);
  return ((4 * Math.PI * G * G * sat.m * rho * log) / v ** 3) * (erf(X) - ((2 * X) / Math.sqrt(Math.PI)) * Math.exp(-X * X)) * KMS;
}

export interface Future {
  /** Centres every `step` million years: [time][galaxy][xyz], kpc. */
  path: Float32Array;
  step: number;
  mass: number[];
  /** When each pair came within MERGE_KPC, million years from now, or null. */
  merged: { a: number; b: number; at: number }[];
  /** Milky Way to Andromeda: when they merge, or null; closest approach before that and when. */
  crash: number | null; closest: number; closestAt: number;
}
/** How quickly two merging galaxies settle into one, million years. For the picture only. */
const SETTLE = 350;
export function run(s: Start, only: readonly Who[] = WHO, step = 10, dt = 1): Future {
  const q = Float64Array.from(s.state), n = 4;
  const on = WHO.map((w) => only.includes(w));
  const h = s.mass.map((m, i) => halo(m, s.conc[i]!));
  /** Galaxies that have merged drag and are dragged as one, led by the heaviest. */
  const lead = [0, 1, 2, 3];
  const acc = new Float64Array(12);
  const path = new Float32Array((SPAN / step + 1) * 12);
  const merged: Future['merged'] = [];
  const joined = new Uint8Array(16);
  let crash: number | null = null, closest = Infinity, closestAt = 0;
  const pairs: [number, number][] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (on[a] && on[b]) pairs.push([a, b]);
  const pull = (t: number): void => {
    acc.fill(0);
    for (const [a, b] of pairs) {
      const A = a * 6, B = b * 6;
      const x = q[B]! - q[A]!, y = q[B + 1]! - q[A + 1]!, z = q[B + 2]! - q[A + 2]!;
      const r2 = x * x + y * y + z * z, r = Math.sqrt(r2);
      const vx = q[B + 3]! - q[A + 3]!, vy = q[B + 4]! - q[A + 4]!, vz = q[B + 5]! - q[A + 5]!, v = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (r < MERGE_KPC && !joined[a * 4 + b]) {
        joined[a * 4 + b] = 1;
        merged.push({ a, b, at: t });
        if (a === 0 && b === 1) crash = t;
        const [la, lb] = [lead[a]!, lead[b]!];
        if (la !== lb) {
          const [top, under] = s.mass[la]! >= s.mass[lb]! ? [la, lb] : [lb, la];
          for (let i = 0; i < n; i++) if (lead[i] === under) lead[i] = top;
          h[top] = halo(h[top]!.m + h[under]!.m, s.conc[top]!);
        }
      }
      if (a === 0 && b === 1 && crash === null && r < closest) { closest = r; closestAt = t; }
      const g = (G * KMS) / (r2 + SOFT * SOFT) ** 1.5;
      const [ma, mb] = [s.mass[a]!, s.mass[b]!];
      acc[a * 3]! += g * mb * x; acc[a * 3 + 1]! += g * mb * y; acc[a * 3 + 2]! += g * mb * z;
      acc[b * 3]! -= g * ma * x; acc[b * 3 + 1]! -= g * ma * y; acc[b * 3 + 2]! -= g * ma * z;
      const [la, lb] = [lead[a]!, lead[b]!];
      if (la === lb) {
        const da = mb / (ma + mb) / SETTLE, db = ma / (ma + mb) / SETTLE;
        acc[a * 3]! += da * vx; acc[a * 3 + 1]! += da * vy; acc[a * 3 + 2]! += da * vz;
        acc[b * 3]! -= db * vx; acc[b * 3 + 1]! -= db * vy; acc[b * 3 + 2]! -= db * vz;
      } else if (la === a && lb === b) {
        const [A_, B_] = [h[a]!, h[b]!], drag = A_.m >= B_.m ? friction(B_, A_, r, v) : friction(A_, B_, r, v);
        if (drag) for (let i = 0; i < n; i++) {
          const side = lead[i] === a ? B_.m : lead[i] === b ? -A_.m : 0, k = (drag * side) / (A_.m + B_.m);
          acc[i * 3]! += k * vx; acc[i * 3 + 1]! += k * vy; acc[i * 3 + 2]! += k * vz;
        }
      }
    }
  };
  const steps = SPAN / dt, every = step / dt;
  pull(0);
  for (let i = 0; i <= steps; i++) {
    if (i % every === 0) for (let a = 0; a < n; a++) for (let k = 0; k < 3; k++) path[(i / every) * 12 + a * 3 + k] = on[a] ? q[a * 6 + k]! : NaN;
    for (let a = 0; a < n; a++) for (let k = 0; k < 3; k++) { q[a * 6 + 3 + k]! += acc[a * 3 + k]! * dt * 0.5; q[a * 6 + k]! += q[a * 6 + 3 + k]! * KMS * dt; }
    pull((i + 1) * dt);
    for (let a = 0; a < n; a++) for (let k = 0; k < 3; k++) q[a * 6 + 3 + k]! += acc[a * 3 + k]! * dt * 0.5;
  }
  return { path, step, mass: s.mass, merged, crash, closest, closestAt };
}
/** Centre of a galaxy at a time, kpc about the shared centre of mass. */
export function centre(f: Future, who: number, t: number): Vec3 {
  const last = SPAN / f.step, u = Math.max(0, Math.min(last, t / f.step)), i = Math.min(last - 1, Math.floor(u)), w = u - i;
  const at = (k: number) => f.path[i * 12 + who * 3 + k]! * (1 - w) + f.path[(i + 1) * 12 + who * 3 + k]! * w;
  return [at(0), at(1), at(2)];
}
export const apart = (f: Future, t: number, a = 0, b = 1): number => { const p = centre(f, a, t), q = centre(f, b, t); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
