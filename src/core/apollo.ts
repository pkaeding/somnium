/** Apollo 11's way to the Moon and back, worked out from the pull of the Earth and the Moon. Pure: no drawing. Units: km, s, hours. */
import { moonOffset } from './ephemeris';
import { DEG, KM_PER_AU } from './units';
import { add, addScaled, cross, dot, len, norm, rotateAbout, scale, sub, type Vec3 } from './vec';

const [GE, GM] = [398600.44, 4902.8];
export const [EARTH_KM, MOON_KM] = [6378, 1737.4];
export const LAUNCH = Date.UTC(1969, 6, 16, 13, 32);
/** Hours from launch. */
export const EVENTS = { away: 2.837, arrive: 75.83, land: 102.76, lift: 124.37, leave: 135.4, home: 195.05, splash: 195.31 } as const;
export const ms = (h: number): number => LAUNCH + h * 36e5;
/** Heights above the ground: leaving Earth, round the Moon, and the bottom of the path home. */
const [PARK, LOW, SKIM] = [334, 111, 40];
export interface Motion { r: Vec3; v: Vec3 }
export interface Step extends Motion { h: number }

const table = (() => { let t: Motion[] | null = null; return () => (t ??= Array.from({ length: 260 }, (_, i) => { const at = (h: number) => scale(moonOffset('moon', ms(h)), KM_PER_AU), h = i - 10; return { r: at(h), v: scale(sub(at(h + 0.1), at(h - 0.1)), 1 / 720) }; })); })();
/** The Moon from the Earth. A smooth curve through hourly places, since each one is slow to work out. */
export function moon(h: number): Motion {
  const T = table(), i = Math.max(0, Math.min(T.length - 2, Math.floor(h + 10))), u = h + 10 - i, [a, b] = [T[i]!, T[i + 1]!], S = 3600;
  const mix = (p: number, q: number, r: number, s: number) => add(addScaled(scale(a.r, p), a.v, q * S), addScaled(scale(b.r, r), b.v, s * S));
  return { r: mix(2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, 3 * u * u - 2 * u ** 3, u ** 3 - u * u), v: scale(mix(6 * u * u - 6 * u, 3 * u * u - 4 * u + 1, 6 * u - 6 * u * u, 3 * u * u - 2 * u), 1 / S) };
}
/** Up from the plane the Moon goes round in. */
export const north: Vec3 = (() => { const m = moon(EVENTS.arrive); return norm(cross(m.r, m.v)); })();
function pull(r: Vec3, h: number): Vec3 {
  const m = moon(h).r, d = sub(r, m);
  // The last part is the Moon tugging on the Earth itself, since we measure from there.
  return add(scale(r, -GE / len(r) ** 3), add(scale(d, -GM / len(d) ** 3), scale(m, -GM / len(m) ** 3)));
}
/** Coast from one place until `stop` says so. Steps shrink near either world. `way` -1 runs time backwards. */
export function coast(from: Step, way: 1 | -1, stop: (s: Step, last: Step) => boolean, limit = 6000): Step[] {
  const out = [from]; let s = from;
  for (let i = 0; i < limit; i++) {
    const near = Math.min(len(s.r) ** 1.5 / Math.sqrt(GE), len(sub(s.r, moon(s.h).r)) ** 1.5 / Math.sqrt(GM)), dt = Math.min(near * 0.035, 1500) * way, H = dt / 3600;
    const f = (r: Vec3, t: number) => pull(r, s.h + t * H), a1 = f(s.r, 0), r2 = addScaled(s.r, s.v, dt / 2), v2 = addScaled(s.v, a1, dt / 2), a2 = f(r2, 0.5), r3 = addScaled(s.r, v2, dt / 2), v3 = addScaled(s.v, a2, dt / 2), a3 = f(r3, 0.5), r4 = addScaled(s.r, v3, dt), v4 = addScaled(s.v, a3, dt), a4 = f(r4, 1);
    const sum = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => add(add(a, d), scale(add(b, c), 2));
    const n: Step = { h: s.h + H, r: addScaled(s.r, sum(s.v, v2, v3, v4), dt / 6), v: addScaled(s.v, sum(a1, a2, a3, a4), dt / 6) };
    out.push(n);
    if (stop(n, s)) break;
    s = n;
  }
  return out;
}
const rising = (s: Step) => dot(s.r, s.v);
/** Past the lowest point over the Earth, or giving up. */
const bottom = (way: number) => (s: Step, l: Step) => (rising(l) * way < 0 && rising(s) * way >= 0 && len(s.r) < 2e5) || Math.abs(s.h) > 249;
/** The path between low over the Moon at one time and low over the Earth at another. */
function leg(atMoon: number, atEarth: number, height: number, /** Near enough to begin the search: turn from straight behind the Moon, and speed. */ start: [number, number]): Step[] {
  const way = atEarth > atMoon ? 1 : -1, m = moon(atMoon), X = norm(m.r), Y = cross(north, X), R = MOON_KM + LOW;
  const run = (angle: number, speed: number) => {
    const out = addScaled(scale(X, Math.cos(angle)), Y, Math.sin(angle)), along = scale(cross(north, out), -1); // round the Moon the opposite way to its own orbit
    return coast({ h: atMoon, r: addScaled(m.r, out, R), v: addScaled(m.v, along, speed) }, way, bottom(way));
  };
  const miss = (p: Step[]): [number, number] => {
    // Lowest point, from the last step, by the shape of the path there.
    const s = p.at(-1)!, h = cross(s.r, s.v), e = len(sub(scale(cross(s.v, h), 1 / GE), norm(s.r))), low = dot(h, h) / GE / (1 + e), back = rising(s) / (dot(s.v, s.v) - GE / len(s.r));
    return [low - EARTH_KM - height, (s.h - back / 3600 - atEarth) * 3600];
  };
  let [a, v] = start;
  for (let i = 0; i < 25; i++) {
    const [x, t] = miss(run(a, v)); if (Math.abs(x) < 1 && Math.abs(t) < 5) break;
    const [xa, ta] = miss(run(a + 1e-4, v)), [xv, tv] = miss(run(a, v + 1e-4)), J = [(xa - x) / 1e-4, (xv - x) / 1e-4, (ta - t) / 1e-4, (tv - t) / 1e-4] as const, D = J[0] * J[3] - J[1] * J[2];
    const da = (J[3] * x - J[1] * t) / D, dv = (J[0] * t - J[2] * x) / D, k = Math.min(1, 0.12 / Math.abs(da), 0.05 / Math.abs(dv));
    a -= da * k; v -= dv * k;
  }
  const p = run(a, v); return way > 0 ? p : p.reverse();
}
const once = <T>(f: () => T) => { let v: T | null = null; return () => (v ??= f()); };
export const outbound = once(() => leg(EVENTS.arrive, EVENTS.away, PARK, [0.0037, 2.5426]));
export const homeward = once(() => leg(EVENTS.leave, EVENTS.home, SKIM, [-0.1861, 2.6156]));
/** A place between two steps of a path. */
export function onPath(p: readonly Step[], h: number): Motion {
  let [a, b] = [0, p.length - 1]; if (h <= p[0]!.h) return p[0]!; if (h >= p[b]!.h) return p[b]!;
  while (b - a > 1) { const m = (a + b) >> 1; if (p[m]!.h <= h) a = m; else b = m; }
  const [s, e] = [p[a]!, p[b]!], T = (e.h - s.h) * 3600, u = (h - s.h) / (e.h - s.h);
  const r = add(addScaled(scale(s.r, 2 * u ** 3 - 3 * u * u + 1), s.v, (u ** 3 - 2 * u * u + u) * T), addScaled(scale(e.r, 3 * u * u - 2 * u ** 3), e.v, (u ** 3 - u * u) * T));
  return { r, v: add(scale(s.v, 1 - u), scale(e.v, u)) };
}
/** Turn in the plane of the Moon's path from one direction to another, radians, going backwards. */
const back = (a: Vec3, b: Vec3) => { const t = Math.atan2(dot(cross(a, b), north), dot(a, b)); return t > 0 ? t - 2 * Math.PI : t; };
/** The craft from the Earth, at any hour of the trip. */
export function craft(h: number): Motion {
  const out = outbound(), home = homeward();
  if (h < EVENTS.away) { // round the Earth, once and a half
    const s = out[0]!, w = Math.sqrt(GE / len(s.r) ** 3), t = (h - EVENTS.away) * 3600 * w; const r = rotateAbout(s.r, north, t); return { r, v: scale(cross(north, r), w) };
  }
  if (h <= EVENTS.arrive) return onPath(out, h);
  if (h < EVENTS.leave) {
    const m = moon(h), p = sub(out.at(-1)!.r, moon(EVENTS.arrive).r), q = sub(home[0]!.r, moon(EVENTS.leave).r), w = Math.sqrt(GM / len(p) ** 3), T = (EVENTS.leave - EVENTS.arrive) * 3600, one = back(p, q), laps = Math.round((w * T + one) / (2 * Math.PI)), k = (one - laps * 2 * Math.PI) / T;
    const r = rotateAbout(p, north, k * (h - EVENTS.arrive) * 3600); return { r: add(m.r, r), v: add(m.v, scale(cross(north, r), k)) };
  }
  return onPath(home, h);
}
/** How far ahead of the Moon they had to aim, degrees. */
export const lead = once(() => Math.atan2(dot(cross(moon(EVENTS.away).r, moon(EVENTS.arrive).r), north), dot(moon(EVENTS.away).r, moon(EVENTS.arrive).r)) / DEG);
export interface Shot { path: Step[]; /** Closest to the Moon's ground, km, and when. */ near: number; at: number; ends: 'moon' | 'earth' | 'round' | 'away'; /** Farthest from Earth, km. */ far: number }
/** Set off at the same moment, but aimed `ahead` degrees in front of the Moon, with `extra` metres a second more. */
export function shoot(ahead: number, extra: number): Shot {
  const s = outbound()[0]!, t = (ahead - lead()) * DEG, speed = len(s.v) + extra / 1000;
  let [near, at, far, ends]: [number, number, number, Shot['ends']] = [Infinity, 0, 0, 'away'];
  const path = coast({ h: s.h, r: rotateAbout(s.r, north, t), v: scale(norm(rotateAbout(s.v, north, t)), speed) }, 1, (n) => {
    const d = len(sub(n.r, moon(n.h).r)) - MOON_KM, up = len(n.r) - EARTH_KM; if (d < near) { near = d; at = n.h; } far = Math.max(far, up);
    if (d < 0) ends = 'moon'; else if (up < 60 && n.h > s.h + 3) ends = near < 2e4 ? 'round' : 'earth';
    return ends !== 'away' || n.h > 240;
  });
  return { path, near: Math.max(0, near), at, ends, far };
}
