import { describe, expect, it } from 'vitest';
import { BIGS, flight, look, ROW, swallows } from '../src/core/giants';
import { effect, EFFECTS, field, fieldLine } from '../src/core/magnet';
import { burst, LAST, oneIn, OUT, share } from '../src/core/bang';
import { muonReach, RAYS, reached, shower, TOP } from '../src/core/rain';
describe('the biggest stars', () => {
  it('stand in order of size, and none overlap', () => { for (let i = 1; i < BIGS.length; i++) { expect(BIGS[i]!.suns).toBeGreaterThan(BIGS[i - 1]!.suns); expect(ROW[i]! - ROW[i - 1]!).toBeGreaterThan(BIGS[i]!.suns + BIGS[i - 1]!.suns); } });
  it('looks straight at each star on its own step, and moves smoothly between', () => { BIGS.forEach((b, i) => { expect(look(i).suns / b.suns).toBeCloseTo(1, 6); expect((look(i).at - ROW[i]!) / b.suns).toBeCloseTo(0, 6); }); for (let s = 0.1; s < 9; s += 0.1) expect(look(s).at).toBeGreaterThan(look(s - 0.1).at); });
  it('knows which planets each would swallow', () => { expect(swallows(1)).toBeNull(); expect(swallows(45)).toBeNull(); expect(swallows(760)).toBe('Mars'); expect(swallows(1840)).toBe('Jupiter'); });
  it('takes most of a year to fly round the Sun', () => { expect(flight(1)).toBeGreaterThan(190); expect(flight(1)).toBeLessThan(215); });
});
describe('the strongest magnets', () => {
  it('fall off with the cube of the distance', () => { expect(field(10)).toBe(1e10); expect(field(1000)).toBeCloseTo(1e4); });
  it('would wipe bank cards from halfway to the Moon, and turn compasses from the Moon’s distance', () => { expect(effect(192000)).toContain('bank card'); expect(effect(400000)).toContain('compass'); expect(effect(1000)).toContain('Deadly'); expect(effect(15)).toContain('could not exist'); });
  it('lists effects from strong to weak', () => { for (let i = 1; i < EFFECTS.length; i++) expect(EFFECTS[i]![0]).toBeLessThan(EFFECTS[i - 1]![0]); });
  it('draws lines from pole to pole that start and end on the star', () => { const l = fieldLine(4, 1, 0.5); expect(Math.hypot(...l[0]!)).toBeCloseTo(1); expect(Math.hypot(...l.at(-1)!)).toBeCloseTo(1); expect(l[0]![1]).toBeGreaterThan(0.8); expect(l.at(-1)![1]).toBeLessThan(-0.8); expect(Math.max(...l.map((p) => Math.hypot(...p)))).toBeCloseTo(4); });
});
describe('the brightest explosions', () => {
  it('point at us once in a few hundred for a narrow beam', () => { expect(share(90)).toBeCloseTo(1); expect(oneIn(5)).toBeGreaterThan(250); expect(oneIn(5)).toBeLessThan(275); });
  it('stay dark until the jets break out, then flicker and fade', () => { expect(burst(OUT - 0.1)).toBe(0); expect(burst(OUT + 4)).toBeGreaterThan(0.9); expect(burst(LAST)).toBeLessThan(0.05); });
});
describe('rain from space', () => {
  it('is the same for the same seed, and every dot is between the ground and the top', () => { const a = shower(RAYS[1], 5), b = shower(RAYS[1], 5); expect(a.at.soft).toEqual(b.at.soft); for (const k of ['first', 'soft', 'muon'] as const) for (let i = 1; i < a.at[k].length; i += 3) { expect(a.at[k][i]!).toBeGreaterThanOrEqual(-0.01); expect(a.at[k][i]!).toBeLessThanOrEqual(TOP + 0.01); } });
  it('grows with the ray, stays small enough to draw, and always lands some muons', () => {
    const mean = (n: number, f: (s: ReturnType<typeof shower>) => number) => { let t = 0; for (let i = 1; i <= 12; i++) t += f(shower(RAYS[n]!, i)); return t / 12; };
    expect(mean(0, (s) => s.soft)).toBeLessThan(2); expect(mean(2, (s) => s.soft)).toBeGreaterThan(5); expect(mean(2, (s) => s.muons)).toBeGreaterThan(mean(0, (s) => s.muons) * 3);
    for (let i = 1; i <= 12; i++) { const s = shower(RAYS[2], i); expect(s.muons).toBeGreaterThanOrEqual(2); expect(s.at.soft.length / 3).toBeLessThan(60000); }
  });
  it('counts the dots that the front has reached', () => { const w = new Float32Array([1, 2, 2, 5]); expect(reached(w, 0)).toBe(0); expect(reached(w, 2)).toBe(3); expect(reached(w, 9)).toBe(4); });
  it('needs slow clocks for muons to reach us', () => { expect(muonReach()).toBeLessThan(1); expect(muonReach(30)).toBeGreaterThan(15); });
});
