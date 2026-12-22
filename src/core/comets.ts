/** Comets: where they are, and where their tails go. */
import { GM_SUN, orbitFromElements, orbitPeriod, orbitState, orbitStateE, type Orbit } from './kepler';
import { DEG, KM_PER_AU } from './units';
import { add, len, scale, type Vec3 } from './vec';

const DAY = 86400000;
/** Julian date to UTC milliseconds. The minute between clock systems does not matter here. */
const jd = (d: number): number => (d - 2440587.5) * DAY;

/**
 * Orbits from JPL Horizons, each taken at closest approach to the Sun: eccentricity, closest distance (AU),
 * tilt, node and argument (degrees), and the time of closest approach (Julian date). Planets tug comets
 * about, so Halley has one orbit for 1986 and another for 2061.
 */
type Elements = readonly [e: number, q: number, i: number, node: number, peri: number, tp: number];
export interface Comet {
  id: string;
  name: string;
  /** What to call this visit. */
  label: string;
  el: Elements;
  /** Overall brightness relative to Halley, for the picture only. */
  bright: number;
  blurb: string;
}
const HALLEY = 'A 15 km lump of ice and dust that comes back every 75 years or so. People have written about its visits for over 2,000 years.';
export const COMETS: readonly Comet[] = [
  { id: 'halley-1986', name: 'Halley’s Comet', label: 'Halley’s Comet, 1986', el: [0.9672792271749998, 0.5871034488173393, 162.2422242700916, 58.85993640671803, 111.8655480539208, 2446470.958961021], bright: 1, blurb: HALLEY },
  { id: 'halley-2061', name: 'Halley’s Comet', label: 'Halley’s Comet, 2061', el: [0.9665767671208376, 0.5927819456133655, 161.9651212647547, 59.39231570156171, 112.0521038268592, 2474034.220125398], bright: 1, blurb: HALLEY },
  { id: 'hale-bopp', name: 'Comet Hale-Bopp', label: 'Hale-Bopp, 1997', el: [0.9951309034576419, 0.9141695085103265, 89.43017647394187, 282.4705967367881, 130.5872456639791, 2450539.633095211], bright: 2.6, blurb: 'A giant, about 60 km across. It could be seen without a telescope for a year and a half, longer than any other comet on record. It will be back in over 2,000 years.' },
  { id: 'neowise', name: 'Comet NEOWISE', label: 'NEOWISE, 2020', el: [0.9991781210696856, 0.2946512465205846, 128.9375034709085, 61.01042915531990, 37.27865401815097, 2459034.178897501], bright: 1, blurb: 'The best comet for northern watchers in over 20 years. It will not return for thousands of years.' },
  { id: 'encke', name: 'Comet Encke', label: 'Encke, 2023', el: [0.8469335003342214, 0.3395980646259845, 11.33644814559638, 334.0187226371818, 187.2883378839035, 2460240.028423240], bright: 0.35, blurb: 'It goes round in only 3.3 years, one of the shortest trips of any known comet, and has lost most of its ice. Its tail is faint.' },
];
export const COMET = (id: string): Comet => COMETS.find((c) => c.id === id) ?? COMETS[0]!;
export const perihelion = (c: Comet): number => jd(c.el[5]);

const orbits = new Map<string, Orbit>();
export function cometOrbit(c: Comet): Orbit {
  let o = orbits.get(c.id);
  if (!o) {
    const [e, q, i, node, peri] = c.el;
    orbits.set(c.id, (o = orbitFromElements({ a: q / (1 - e), e, i: i * DEG, node: node * DEG, peri: peri * DEG, M0: 0, epoch: 0 })));
  }
  return o;
}
/** Days since closest approach is the clock of the orbit. */
export const cometDays = (c: Comet, ms: number): number => (ms - perihelion(c)) / DAY;
export const cometState = (c: Comet, ms: number): { r: Vec3; v: Vec3 } => orbitState(cometOrbit(c), cometDays(c, ms));
export const cometYears = (c: Comet): number => orbitPeriod(cometOrbit(c)) / 365.25;
export const kmPerSecond = (v: Vec3): number => (len(v) * KM_PER_AU) / 86400;
/** The path from a little before to a little after, close to the Sun or all of it. n+1 points. */
export function cometPath(c: Comet, n = 400, maxAu = Infinity): Vec3[] {
  const o = cometOrbit(c);
  const c0 = Math.min(1, Math.max(-1, (1 - maxAu / o.a) / o.e));
  const E = maxAu >= o.a * (1 + o.e) ? Math.PI : Math.acos(c0);
  // Close spacing near the Sun, where the path bends most.
  return Array.from({ length: n + 1 }, (_, k) => { const x = (k / n) * 2 - 1; return orbitStateE(o, E * x * (0.35 + 0.65 * x * x)).r; });
}

/** How hard the Sun is boiling it, 0 to 1. Water ice hardly stirs beyond about 3 AU. */
export function activity(r: number): number {
  const x = 0.9 / r;
  return Math.min(1, x * x * Math.exp(-((r / 3) ** 4)));
}

/** A grain of dust: `beta` is how much of the Sun's gravity its own share of sunlight cancels; `age` in days. */
export interface Grain { beta: number; age: number }
/**
 * Where a grain that left the comet `age` days ago is now, in AU from the Sun. It starts with the comet's own
 * motion, then feels weaker gravity, so it lags behind on a wider path. That is what bends a dust tail.
 */
export function grainPos(c: Comet, ms: number, g: Grain, steps = 24): Vec3 {
  let { r, v } = cometState(c, ms - g.age * DAY);
  const mu = GM_SUN * (1 - g.beta);
  const h = g.age / steps;
  const pull = (p: Vec3): Vec3 => scale(p, -mu / len(p) ** 3);
  let a = pull(r);
  for (let i = 0; i < steps; i++) {
    r = add(r, add(scale(v, h), scale(a, (h * h) / 2)));
    const b = pull(r);
    v = add(v, scale(add(a, b), h / 2));
    a = b;
  }
  return r;
}
