/** A cold cloud falls in on itself and breaks up into stars. A small pull-on-everything model. Pure: no drawing. */
import { rng } from './galaxy';

export interface Cloud { n: number; at: Float32Array; v: Float32Array; pull: Float32Array; weight: Float32Array; /** 1 once it is a star. */ star: Uint8Array; alive: Uint8Array; t: number }
/** Weight of the whole cloud in Suns. Lengths are in cloud radii; time 1 is about how long it would take to fall in. */
export const SUNS = 400;
/** The dice are the cloud's stirring; `warm` is how hard it pushes back, 1 being just enough to hold it up. */
export function cloud(n: number, seed: number, warm: number): Cloud {
  const d = rng(seed), g = () => Math.sqrt(-2 * Math.log(1 - d())) * Math.cos(2 * Math.PI * d()), c: Cloud = { n, at: new Float32Array(n * 3), v: new Float32Array(n * 3), pull: new Float32Array(n * 3), weight: new Float32Array(n).fill(1 / n), star: new Uint8Array(n), alive: new Uint8Array(n).fill(1), t: 0 };
  // Stirred in broad swirls, as real clouds are: neighbours start off moving together, so they pile up in sheets and threads.
  const waves = Array.from({ length: 14 }, () => { const k = [g(), g(), g()].map((x) => x * 2.4), a = [g(), g(), g()], q = (a[0]! * k[0]! + a[1]! * k[1]! + a[2]! * k[2]!) / (k[0]! ** 2 + k[1]! ** 2 + k[2]! ** 2); return { k, a: a.map((x, i) => x - 0.45 * q * k[i]!), p: 2 * Math.PI * d() }; });
  let sum = 0; for (let i = 0; i < n; i++) {
    const z = 2 * d() - 1, w = 2 * Math.PI * d(), r = Math.cbrt(d()), s = Math.sqrt(1 - z * z), p = [r * s * Math.cos(w), r * z, r * s * Math.sin(w)], v = [0, 0, 0];
    for (const u of waves) { const f = Math.sin(u.k[0]! * p[0]! + u.k[1]! * p[1]! + u.k[2]! * p[2]! + u.p); for (let j = 0; j < 3; j++) v[j]! += u.a[j]! * f; }
    c.at.set(p, 3 * i); c.v.set(v, 3 * i); sum += v[0]! ** 2 + v[1]! ** 2 + v[2]! ** 2;
  }
  // Held up in all when the moving is half the binding: speed squared 3/5 for an even ball of weight 1 and radius 1.
  const k = Math.sqrt((0.6 * warm) / (sum / n)); for (let i = 0; i < 3 * n; i++) c.v[i]! *= k; return c;
}
const SOFT = 0.02 ** 2, GRAB = 0.035, CROWD = 9;
/** One step. Gas that runs into gas loses speed, as it shines its heat away. Where it gets crowded a star forms, and takes in what comes near. */
export function step(c: Cloud, dt: number): void {
  const { n, at, v, pull, weight, star, alive } = c, near = new Uint16Array(n), kin = new Float32Array(n * 3); pull.fill(0);
  for (let i = 0; i < n; i++) { if (!alive[i]) continue; const x = at[3 * i]!, y = at[3 * i + 1]!, z = at[3 * i + 2]!, wi = weight[i]!;
    for (let j = i + 1; j < n; j++) { if (!alive[j]) continue; const a = at[3 * j]! - x, b = at[3 * j + 1]! - y, e = at[3 * j + 2]! - z, r2 = a * a + b * b + e * e, q = 1 / ((r2 + SOFT) * Math.sqrt(r2 + SOFT)), p = weight[j]! * q, s = wi * q;
      pull[3 * i]! += a * p; pull[3 * i + 1]! += b * p; pull[3 * i + 2]! += e * p; pull[3 * j]! -= a * s; pull[3 * j + 1]! -= b * s; pull[3 * j + 2]! -= e * s;
      if (r2 < GRAB * GRAB * 4 && !star[i] && !star[j]) { near[i]!++; near[j]!++; for (let k = 0; k < 3; k++) { kin[3 * i + k]! += v[3 * j + k]!; kin[3 * j + k]! += v[3 * i + k]!; } } } }
  const drag = Math.min(0.5, dt * 5);
  for (let i = 0; i < n; i++) { if (!alive[i]) continue; for (let k = 0; k < 3; k++) { const q = 3 * i + k; if (!star[i] && near[i]! > 1) v[q]! += (kin[q]! / near[i]! - v[q]!) * drag; v[q]! += pull[q]! * dt; at[q]! += v[q]! * dt; } }
  for (let i = 0; i < n; i++) if (alive[i] && !star[i] && near[i]! >= CROWD) { let clear = true; for (let j = 0; j < n && clear; j++) if (star[j] && alive[j] && (at[3 * j]! - at[3 * i]!) ** 2 + (at[3 * j + 1]! - at[3 * i + 1]!) ** 2 + (at[3 * j + 2]! - at[3 * i + 2]!) ** 2 < (3 * GRAB) ** 2) clear = false; if (clear) star[i] = 1; }
  for (let i = 0; i < n; i++) if (star[i] && alive[i]) for (let j = 0; j < n; j++) if (alive[j] && !star[j]) { const r2 = (at[3 * j]! - at[3 * i]!) ** 2 + (at[3 * j + 1]! - at[3 * i + 1]!) ** 2 + (at[3 * j + 2]! - at[3 * i + 2]!) ** 2; if (r2 < GRAB * GRAB) { const w = weight[i]! + weight[j]!; for (let k = 0; k < 3; k++) { v[3 * i + k] = (v[3 * i + k]! * weight[i]! + v[3 * j + k]! * weight[j]!) / w; at[3 * i + k] = (at[3 * i + k]! * weight[i]! + at[3 * j + k]! * weight[j]!) / w; } weight[i] = w; alive[j] = 0; } }
  c.t += dt;
}
export const stars = (c: Cloud): number[] => { const l: number[] = []; for (let i = 0; i < c.n; i++) if (c.star[i] && c.alive[i]) l.push(c.weight[i]! * SUNS); return l.sort((a, b) => b - a); };
