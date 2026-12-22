/** Aim a spacecraft past Jupiter and see where it goes. Arrival speed and direction are Voyager 2's own. */
import { BODY, type BodyId } from '../data/bodies';
import { position } from './ephemeris';
import { GM_SUN } from './kepler';
import { probe, probeState, type Motion } from './probes';
import { DEG, KM_PER_AU, KM_S_PER_AU_DAY } from './units';
import { add, addScaled, cross, dist, dot, len, norm, scale, sub, type Vec3 } from './vec';

const DAY = 86400e3;
const FLYBY = probe('v2').flybys.find((f) => f.planet === 'jupiter')!;
/** Closest approach. */
export const MEET = FLYBY.ms;
/** Jupiter's pull, AU^3 a day^2, and size, AU. */
const GM = BODY.jupiter.gm * (86400 ** 2) / KM_PER_AU ** 3;
export const RJ = BODY.jupiter.radiusKm / KM_PER_AU;
const planetV = (id: BodyId, ms: number): Vec3 => scale(sub(position(id, ms + 1800e3), position(id, ms - 1800e3)), 24);

/** How to pass: closest distance from the middle in Jupiter radii, and the side. 0 is behind it, 90 over the north, 180 in front, -90 under the south. */
export interface Aim { near: number; side: number }
interface Way { S: Vec3; T: Vec3; N: Vec3; speed: number }

/** Direction and speed of a pass long before and after it, from one place and speed close by. */
function ends(r: Vec3, v: Vec3): { into: Vec3; speed: number; near: number; to: Vec3 } {
  const speed = Math.sqrt(dot(v, v) - (2 * GM) / len(r)), h = cross(r, v), a = GM / speed ** 2;
  const eVec = sub(scale(cross(v, h), 1 / GM), norm(r)), e = len(eVec), P = norm(eVec), Q = norm(cross(h, P));
  const s = 1 / e, c = Math.sqrt(1 - s * s);
  // The incoming direction leans half the turn off the direction at closest approach.
  return { into: addScaled(scale(Q, c), P, s), to: addScaled(scale(Q, c), P, -s), speed, near: a * (e - 1), };
}
const real = ends(FLYBY.path[0]!.slice(1, 4) as unknown as Vec3, FLYBY.path[0]!.slice(4, 7) as unknown as Vec3);
const VJ = planetV('jupiter', MEET);
const way: Way = (() => {
  const S = real.into, T = norm(addScaled(VJ, S, -dot(VJ, S))), n = cross(S, T);
  return { S, T, N: n[1] > 0 ? n : scale(n, -1), speed: real.speed };
})();
const off = (side: number): Vec3 => add(scale(way.T, -Math.cos(side * DEG)), scale(way.N, Math.sin(side * DEG)));
/** Voyager 2's own aim, read back from its path. */
export const VOYAGER: Aim = (() => {
  const b = norm(addScaled(sub(real.into, real.to), way.S, -dot(sub(real.into, real.to), way.S)));
  return { near: FLYBY.closest / RJ, side: Math.atan2(dot(b, way.N), -dot(b, way.T)) / DEG };
})();

/** Angle Jupiter turns the path through, degrees. */
export const turn = (near: number): number => (2 * Math.asin(1 / (1 + (near * RJ * way.speed ** 2) / GM))) / DEG;
/** Place and velocity seen from Jupiter, some days from closest approach. */
export function passing(aim: Aim, days: number): Motion {
  const a = GM / way.speed ** 2, e = 1 + (aim.near * RJ) / a, half = (turn(aim.near) / 2) * DEG, b = off(aim.side);
  const P = add(scale(way.S, Math.sin(half)), scale(b, Math.cos(half))), Q = add(scale(way.S, Math.cos(half)), scale(b, -Math.sin(half)));
  const n = Math.sqrt(GM / a ** 3), M = n * days;
  let H = Math.asinh(M / e);
  for (let i = 0; i < 40; i++) { const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1); H -= d; if (Math.abs(d) < 1e-12) break; }
  const w = Math.sqrt(e * e - 1), rate = n / (e * Math.cosh(H) - 1);
  return { r: add(scale(P, a * (e - Math.cosh(H))), scale(Q, a * w * Math.sinh(H))), v: add(scale(P, -a * Math.sinh(H) * rate), scale(Q, a * w * Math.cosh(H) * rate)) };
}
/** Seen from the Sun, with Jupiter's own motion added. Good for a few weeks either side. */
export function passingSun(aim: Aim, days: number): Motion { const p = passing(aim, days); return { r: add(position('jupiter', MEET + days * DAY), p.r), v: add(planetV('jupiter', MEET + days * DAY), p.v) }; }
export const kms = (v: Vec3): number => len(v) * KM_S_PER_AU_DAY;
/** Speed long before and long after, seen from Jupiter (always the same) and from the Sun. */
export function speeds(aim: Aim): { jupiter: number; before: number; after: number; leaving: Vec3 } {
  const d = turn(aim.near) * DEG, out = scale(add(scale(way.S, Math.cos(d)), scale(off(aim.side), -Math.sin(d))), way.speed), leaving = add(VJ, out);
  return { jupiter: way.speed * KM_S_PER_AU_DAY, before: kms(add(VJ, scale(way.S, way.speed))), after: kms(leaving), leaving };
}

export interface Trip { /** Days after Jupiter, place. */ path: { d: number; r: Vec3; v: Vec3 }[]; /** AU; Infinity if it never comes back. */ far: number; near: number; /** Degrees out of Earth's plane. */ tilt: number; hitsSun: boolean }
export const YEARS = 13;
/** Coast round the Sun from Jupiter, with only the Sun pulling. */
export function trip(v0: Vec3, years = YEARS): Trip {
  let r = position('jupiter', MEET), v = v0, d = 0;
  const h = cross(r, v), E = dot(v, v) / 2 - GM_SUN / len(r), e = Math.sqrt(Math.max(0, 1 + (2 * E * dot(h, h)) / GM_SUN ** 2)), a = -GM_SUN / (2 * E);
  const near = dot(h, h) / GM_SUN / (1 + e), far = E >= 0 ? Infinity : a * (1 + e), path = [{ d, r, v }];
  const pull = (q: Vec3): Vec3 => scale(q, -GM_SUN / len(q) ** 3);
  let hitsSun = false;
  for (let i = 0; i < 40000 && d < years * 365.25; i++) {
    // Short steps near the Sun, long ones far out.
    const dt = Math.min(0.02 * Math.sqrt(len(r) ** 3 / GM_SUN), 12);
    v = addScaled(v, pull(r), dt / 2); r = addScaled(r, v, dt); v = addScaled(v, pull(r), dt / 2); d += dt;
    path.push({ d, r, v });
    if (len(r) * KM_PER_AU < BODY.sun.radiusKm) { hitsSun = true; break; }
  }
  return { path, far, near, tilt: Math.acos(Math.abs(h[1]) / len(h)) / DEG * (h[1] < 0 ? -1 : 1), hitsSun };
}
export function placeOn(t: Trip, days: number): Motion {
  const p = t.path;
  let lo = 0, hi = p.length - 1;
  if (days >= p[hi]!.d) return p[hi]!;
  if (days <= 0) return p[0]!;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m]!.d <= days) lo = m; else hi = m; }
  const u = (days - p[lo]!.d) / (p[hi]!.d - p[lo]!.d), mix = (x: Vec3, y: Vec3) => add(scale(x, 1 - u), scale(y, u));
  return { r: mix(p[lo]!.r, p[hi]!.r), v: mix(p[lo]!.v, p[hi]!.v) };
}
/** How near the trip comes to a planet, and when. */
export function nearest(t: Trip, id: BodyId): { au: number; days: number } {
  let best = { au: Infinity, days: 0 };
  for (let d = 60; d <= t.path.at(-1)!.d; d += 10) { const au = dist(placeOn(t, d).r, position(id, MEET + d * DAY)); if (au < best.au) best = { au, days: d }; }
  return best;
}
/** Where it would have gone had Jupiter not been there. */
export const missed = (): Trip => trip(add(VJ, scale(way.S, way.speed)));
export const arriving = (): Motion => probeState(probe('v2'), MEET - 15 * DAY)!;
/** What Jupiter pays, metres it falls behind in a trillion years, for a craft of 722 kg. */
export const paid = (aim: Aim): number => { const s = speeds(aim); return (722 / 1.898e27) * Math.abs(s.after - s.before) * 1000 * 3.156e19; };
