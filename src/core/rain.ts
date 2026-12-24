/** A shower of particles set off by one cosmic ray. Pure: no drawing. Heights in km. */
import { rng } from './galaxy';
import type { Vec3 } from './vec';
export const TOP = 26;
export const RAYS = [{ id: 'small', label: 'An ordinary one', split: 6 }, { id: 'large', label: 'A strong one', split: 9 }, { id: 'huge', label: 'The strongest ever caught', split: 11 }] as const;
export type Ray = (typeof RAYS)[number];
export type Kind = 'first' | 'soft' | 'muon';
export interface Shower { /** Dots along the tracks of each kind, in order of time; x, y (height) and z. */ at: Record<Kind, Float32Array>; /** km travelled by the front when each dot is reached. */ when: Record<Kind, Float32Array>; hit: number; muons: number; soft: number; end: number }
export function shower(ray: Ray, seed: number): Shower {
  const r = rng(seed), dots: Record<Kind, [number, Vec3][]> = { first: [], soft: [], muon: [] }, hit = 17 + 4 * r(); let muons = 0, soft = 0;
  const track = (kind: Kind, p: Vec3, d: Vec3, long: number, t: number): [Vec3, number, boolean] => {
    const m = Math.hypot(...d), u: Vec3 = [d[0] / m, d[1] / m, d[2] / m], reach = u[1] < 0 ? Math.min(long, -p[1] / u[1]) : long, step = kind === 'soft' ? 0.13 : 0.1;
    for (let s = 0; s < reach; s += step) dots[kind].push([t + s, [p[0] + u[0] * s, p[1] + u[1] * s, p[2] + u[2] * s]]);
    return [[p[0] + u[0] * reach, Math.max(0, p[1] + u[1] * reach), p[2] + u[2] * reach], t + reach, reach < long];
  };
  const bend = (d: Vec3, k: number): Vec3 => [d[0] + (r() - 0.5) * k, d[1], d[2] + (r() - 0.5) * k];
  const split = (p: Vec3, d: Vec3, t: number, left: number): void => {
    if (left <= 0) return;
    for (let i = 0; i < 2; i++) { const e = bend(d, 0.42), [q, u, down] = track('soft', p, e, 0.8 + 1.6 * r(), t); if (down) soft++; else split(q, e, u, left - 1 - (r() < 0.3 ? 1 : 0)); }
    if (r() < 0.16) { const [, , down] = track('muon', p, bend(d, 0.3), 99, t); if (down) muons++; }
  };
  const d: Vec3 = [(r() - 0.5) * 0.3, -1, (r() - 0.5) * 0.3], [p, t] = track('first', [-d[0] * (TOP - hit), TOP, -d[2] * (TOP - hit)], d, (TOP - hit) * Math.hypot(...d), 0);
  for (let i = 0; i < 2; i++) { track('muon', p, bend(d, 0.34), 99, t); muons++; } split(p, d, t, ray.split);
  const at = {} as Shower['at'], when = {} as Shower['when']; let end = 0;
  for (const k of ['first', 'soft', 'muon'] as const) { const l = dots[k].sort((a, b) => a[0] - b[0]); at[k] = new Float32Array(l.flatMap((x) => x[1])); when[k] = new Float32Array(l.map((x) => x[0])); end = Math.max(end, l.at(-1)?.[0] ?? 0); }
  return { at, when, hit, muons, soft, end };
}
/** How many dots of one kind the front has reached. */
export function reached(when: Float32Array, t: number): number { let lo = 0, hi = when.length; while (lo < hi) { const m = (lo + hi) >> 1; if (when[m]! <= t) lo = m + 1; else hi = m; } return lo; }
/** km that a muon covers in its mean life of 2.2 millionths of a second, for a clock running `slow` times slower. */
export const muonReach = (slow = 1): number => 0.659 * slow;
