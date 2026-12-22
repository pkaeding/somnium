/** The five spacecraft on their way out of the solar system. Pure: no drawing. */
import { PATHS, type PathRow } from '../data/probepaths';
import type { BodyId } from '../data/bodies';
import { position } from './ephemeris';
import { KM_S_PER_AU_DAY } from './units';
import { add, addScaled, len, scale, sub, type Vec3 } from './vec';

const DAY = 86400000;
export interface Flyby { planet: BodyId; /** Time of closest approach. */ ms: number; /** Distance from the planet's centre, AU. */ closest: number; path: readonly PathRow[] }
export interface Probe { id: string; name: string; color: string; sun: readonly PathRow[]; flybys: readonly Flyby[] }
export interface Motion { r: Vec3; v: Vec3 }

/** Position and velocity on the smooth curve through a table. Beyond its end, straight on. */
export function along(t: readonly PathRow[], ms: number): Motion {
  let [lo, hi] = [0, t.length - 1];
  const at = (k: PathRow): Motion => ({ r: [k[1], k[2], k[3]], v: [k[4], k[5], k[6]] });
  if (ms >= t[hi]![0]) { const e = at(t[hi]!); return { r: addScaled(e.r, e.v, (ms - t[hi]![0]) / DAY), v: e.v }; }
  if (ms <= t[0]![0]) return at(t[0]!);
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m]![0] <= ms) lo = m; else hi = m; }
  const [a, b] = [at(t[lo]!), at(t[hi]!)];
  const h = (t[hi]![0] - t[lo]![0]) / DAY;
  const u = (ms - t[lo]![0]) / DAY / h;
  const mix = (ka: number, kva: number, kb: number, kvb: number): Vec3 => add(addScaled(scale(a.r, ka), a.v, kva), addScaled(scale(b.r, kb), b.v, kvb));
  return {
    r: mix(2 * u ** 3 - 3 * u * u + 1, (u ** 3 - 2 * u * u + u) * h, 3 * u * u - 2 * u ** 3, (u ** 3 - u * u) * h),
    v: mix((6 * u * u - 6 * u) / h, 3 * u * u - 4 * u + 1, (6 * u - 6 * u * u) / h, 3 * u * u - 2 * u),
  };
}

function flyby(planet: string, path: readonly PathRow[]): Flyby {
  const d = (ms: number) => len(along(path, ms).r);
  let [lo, hi] = [path[0]![0], path.at(-1)![0]];
  while (hi - lo > 1000) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]; if (d(a) < d(b)) hi = b; else lo = a; }
  return { planet: planet as BodyId, ms: (lo + hi) / 2, closest: d((lo + hi) / 2), path };
}
const make = (id: string, name: string, color: string): Probe =>
  ({ id, name, color, sun: PATHS[id]!.sun, flybys: Object.entries(PATHS[id]!.flybys).map(([p, t]) => flyby(p, t)).sort((a, b) => a.ms - b.ms) });
export const PROBES: readonly Probe[] = [
  make('v1', 'Voyager 1', '#f0c15a'), make('v2', 'Voyager 2', '#8fd6c0'), make('nh', 'New Horizons', '#ff7d5c'), make('p10', 'Pioneer 10', '#b39bff'), make('p11', 'Pioneer 11', '#6f9bff'),
];
export const probe = (id: string): Probe => PROBES.find((p) => p.id === id)!;
export const launched = (p: Probe): number => p.sun[0]![0];

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const planetMotion = (id: BodyId, ms: number): Motion => {
  const H = 1800000;
  return { r: position(id, ms), v: scale(sub(position(id, ms + H), position(id, ms - H)), DAY / (2 * H)) };
};
/** Place and velocity seen from the Sun, AU and AU a day. Null before launch. */
export function probeState(p: Probe, ms: number): Motion | null {
  if (ms < launched(p)) return null;
  const far = along(p.sun, ms);
  // Near a planet, measure from the planet as we draw it: a tiny error in either would put the craft inside it.
  const f = p.flybys.find((x) => Math.abs(x.ms - ms) < 19 * DAY);
  if (!f) return far;
  const w = 1 - smooth(12, 19, Math.abs(f.ms - ms) / DAY);
  const [a, b] = [planetMotion(f.planet, ms), along(f.path, ms)];
  return { r: add(scale(far.r, 1 - w), scale(add(a.r, b.r), w)), v: add(scale(far.v, 1 - w), scale(add(a.v, b.v), w)) };
}
export const kmS = (v: Vec3): number => len(v) * KM_S_PER_AU_DAY;
/** Speed round the Sun 20 days before and after a planet, km/s. */
export const boost = (p: Probe, f: Flyby): [number, number] => [kmS(probeState(p, f.ms - 20 * DAY)!.v), kmS(probeState(p, f.ms + 20 * DAY)!.v)];

/** The path as points for drawing: close together where it bends. */
export function pathPoints(p: Probe, until = p.sun.at(-1)![0]): { ms: number; r: Vec3 }[] {
  const t = new Set<number>();
  p.sun.forEach((k, i) => { const next = p.sun[i + 1]; if (next) for (let j = 0; j < 6; j++) t.add(k[0] + ((next[0] - k[0]) * j) / 6); });
  t.add(until);
  for (const f of p.flybys) for (let d = -18; d <= 18; d += 2) t.add(f.ms + d * DAY);
  return [...t].filter((x) => x <= until).sort((a, b) => a - b).map((ms) => ({ ms, r: probeState(p, ms)!.r }));
}
