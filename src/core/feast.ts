/** A small galaxy pulled apart by ours. Pure: no drawing. kpc, and kpc per billion years. */
import { rng } from './galaxy';
export const SPAN = 5, SHOTS = 126, STARS = 2600;
/** Our galaxy's pull: a steady 220 km/s for a circling star, a little squashed. */
const V2 = 225 ** 2, CORE2 = 4, Q2 = 0.9 ** 2, G = 4.5e-6;
/** The small galaxy's weight in Suns, as it is stripped. */
export const weight = (t: number): number => 1.2e9 * Math.exp(-t / 1.4);
const pull = (x: number, y: number, z: number): [number, number, number] => { const d = x * x + (y * y) / Q2 + z * z + CORE2; return [(-V2 * x) / d, (-V2 * y) / Q2 / d, (-V2 * z) / d]; };
export interface Feast { shots: Float32Array[]; middle: Float32Array }
/** Every star followed for five billion years; one picture every 40 million. */
export function feast(n = STARS, seed = 1994): Feast {
  const r = rng(seed), g = () => (r() + r() + r() + r() - 2) * 1.73, p = new Float64Array(n * 3), v = new Float64Array(n * 3), c = [52, 14, 0], u = [-12, 104, 52], sub = 10, dt = SPAN / (SHOTS - 1) / sub;
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { p[i * 3 + a] = c[a]! + g() * 0.9; v[i * 3 + a] = u[a]! + g() * 13; }
  const shots: Float32Array[] = [Float32Array.from(p)], middle = new Float32Array(SHOTS * 3); middle.set(c);
  const step = (q: Float64Array | number[], w: Float64Array | number[], i: number, m: number) => { const f = pull(q[i]!, q[i + 1]!, q[i + 2]!); if (m) { const x = c[0]! - q[i]!, y = c[1]! - q[i + 1]!, z = c[2]! - q[i + 2]!, k = (G * m) / (x * x + y * y + z * z + 1) ** 1.5; f[0] += k * x; f[1] += k * y; f[2] += k * z; } w[i] = w[i]! + f[0] * dt; w[i + 1] = w[i + 1]! + f[1] * dt; w[i + 2] = w[i + 2]! + f[2] * dt; q[i] = q[i]! + w[i]! * dt; q[i + 1] = q[i + 1]! + w[i + 1]! * dt; q[i + 2] = q[i + 2]! + w[i + 2]! * dt; };
  for (let s = 1; s < SHOTS; s++) { for (let k = 0; k < sub; k++) { const m = weight((s - 1 + k / sub) * (SPAN / (SHOTS - 1))); for (let i = 0; i < n; i++) step(p, v, i * 3, m); step(c, u, 0, 0); } shots.push(Float32Array.from(p)); middle.set(c, s * 3); }
  return { shots, middle };
}
/** The share of its stars still within `reach` kpc of the small galaxy's middle. */
export function held(f: Feast, shot: number, reach = 4): number { const p = f.shots[shot]!, m = f.middle, o = shot * 3; let n = 0; for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i]! - m[o]!, p[i + 1]! - m[o + 1]!, p[i + 2]! - m[o + 2]!) < reach) n++; return n / (p.length / 3); }
