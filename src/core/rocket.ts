/** Why rockets are nearly all fuel. Pure: no drawing. Tonnes and km/s. */
export const EMPTY = 0.08;
/** Tonnes in one stage that gives `gain` to `load`, or null if no size is enough. */
export function stage(load: number, gain: number, jet: number): number | null { const r = Math.exp(gain / jet), d = 1 - r * EMPTY; return d <= 0 ? null : (load * (r - 1)) / d; }
/** Stage weights, bottom first, when the work is shared evenly. */
export function build(load: number, gain: number, jet: number, stages: number): number[] | null {
  const out: number[] = []; let top = load;
  for (let i = 0; i < stages; i++) { const s = stage(top, gain / stages, jet); if (s === null) return null; out.unshift(s); top += s; }
  return out;
}
/** Half-width and length, metres, of a tank holding this many tonnes. */
export const shape = (t: number): { r: number; h: number } => { const r = Math.cbrt(t / (8 * Math.PI)); return { r, h: 8 * r }; };
export interface Part { name: string; full: number; empty: number; jet: number; h: number; r: number }
export const SATURN5: readonly Part[] = [
  { name: 'First stage', full: 2214, empty: 137, jet: 2.5, h: 42, r: 5.05 },
  { name: 'Second stage', full: 470, empty: 43, jet: 4.16, h: 25, r: 5.05 },
  { name: 'Third stage', full: 120.5, empty: 15.2, jet: 4.16, h: 18, r: 3.3 },
];
export const SHIP = { t: 43.5, h: 25, r: 1.95 };
/** Weight on the pad, or with this many stages gone. */
export const left = (gone: number): number => SHIP.t + SATURN5.slice(gone).reduce((s, p) => s + p.full, 0);
export const gain = (i: number): number => { const p = SATURN5[i]!, m = left(i); return p.jet * Math.log(m / (m - p.full + p.empty)); };
