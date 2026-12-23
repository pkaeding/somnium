/** Grow planets out of a ring of small worlds: a toy with real rules of thumb. Pure: no drawing. Earth masses, AU, years. */
import { dice } from './made';

/** Beyond this it was cold enough for ice, so there was far more solid stuff. */
export const FROST = 2.7;
export interface World { id: number; a: number; rock: number; gas: number; angle: number }
/** Something that happened: `into` swallowed `gone`, or drew in `gas`. */
export interface Step { t: number; into: number; gone?: number; a: number; rock: number; gas: number }
export interface History { start: World[]; steps: Step[]; /** When the disc's gas blew away. */ clear: number }
const IN = 0.4, OUT = 30, MANY = 100, SUN = 332946;
export const FIRST = 1e4, LAST = 2e8;
/** The gap between two worlds, against the reach of their joint pull. */
const reach = (p: World, q: World): number => ((p.rock + p.gas + q.rock + q.gas) / (3 * SUN)) ** (1 / 3) * ((p.a + q.a) / 2);
export function grow(seed: number, dust = 1): History {
  const d = dice(seed * 48271 + 7); for (let i = 0; i < 6; i++) d();
  const edge = (i: number) => IN * (OUT / IN) ** (i / MANY), start = Array.from({ length: MANY }, (_, i): World => { const lo = edge(i), hi = edge(i + 1), a = lo + (hi - lo) * (0.25 + 0.5 * d()); return { id: i, a, rock: 1.5 * dust * 2 * (Math.sqrt(hi) - Math.sqrt(lo)) * (a > FROST ? 4 : 1) * (0.6 + 0.8 * d()), gas: 0, angle: 2 * Math.PI * d() }; });
  const clear = 2e6 + 6e6 * d(), now = start.map((w) => ({ ...w })), steps: Step[] = [], mood = start.map(() => 0.75 + 0.5 * d());
  let t = FIRST;
  const note = (w: World, gone?: number) => steps.push({ t, into: w.id, gone, a: w.a, rock: w.rock, gas: w.gas });
  for (;;) {
    // The most crowded pair goes next. Wide pairs take longer to disturb each other, and slow outer paths have thick gas and ice to help them.
    let best = -1, tight = Infinity; for (let i = 0; i + 1 < now.length; i++) { const p = now[i]!, q = now[i + 1]!, k = ((q.a - p.a) / reach(p, q)) * mood[p.id]! / (p.gas + q.gas > 20 ? 8 : p.a > FROST ? 17 : 28); if (k < tight) { tight = k; best = i; } }
    if (best < 0 || tight > 1) break;
    const p = now[best]!, q = now[best + 1]!, due = FIRST * 10 ** (tight * 4) * (p.a > FROST ? 0.12 : 1); if (due > LAST) break; t = Math.max(t * 1.0005, due);
    const [big, small] = p.rock + p.gas >= q.rock + q.gas ? [p, q] : [q, p], m = big.rock + big.gas, n = small.rock + small.gas;
    big.a = ((m * Math.sqrt(big.a) + n * Math.sqrt(small.a)) / (m + n)) ** 2; big.rock += small.rock; big.gas += small.gas; now.splice(now.indexOf(small), 1); note(big, small.id);
    // A heavy core pulls in gas in a rush, if there is any left.
    if (big.gas === 0 && big.rock > 6.5 && t < clear) { t *= 1.02; big.gas = big.a < 14 ? 40 + 300 * d() ** 1.5 : 2 + 4 * d(); note(big); }
  }
  return { start, steps, clear };
}
/** Who is there at a time. */
export function worldsAt(h: History, t: number): World[] {
  const m = new Map(h.start.map((w) => [w.id, { ...w }]));
  for (const s of h.steps) { if (s.t > t) break; const w = m.get(s.into)!; w.a = s.a; w.rock = s.rock; w.gas = s.gas; if (s.gone !== undefined) m.delete(s.gone); }
  return [...m.values()].sort((p, q) => p.a - q.a);
}
export const mass = (w: World): number => w.rock + w.gas;
export const kind = (w: World): 'speck' | 'rock' | 'ice' | 'gas' => (w.gas > 20 ? 'gas' : mass(w) < 0.05 ? 'speck' : w.a > FROST ? (mass(w) > 5 ? 'ice' : 'speck') : 'rock');
export const OURS: readonly World[] = ([[0.387, 0.055, 0], [0.723, 0.815, 0], [1, 1, 0], [1.524, 0.107, 0], [5.203, 20, 298], [9.54, 20, 75], [19.2, 12.5, 2], [30.1, 14.5, 2.6]] as const).map(([a, rock, gas], id) => ({ id, a, rock, gas, angle: id * 2.4 }));
