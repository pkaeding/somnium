import { describe, expect, it } from 'vitest';
import { DAY as LONG, LAP, pace, past, path, sunrises, up, wide } from '../src/core/mercury';
import { apart, gap, meetings, MEETINGS } from '../src/core/meet';
import { edge, escape, pull, slow, spoon } from '../src/core/squeeze';
describe('Mercury’s long day', () => {
  it('has a day of two years', () => { expect(LONG).toBeCloseTo(176, 0); expect(past(LONG, 0) - past(0, 0)).toBeCloseTo(360); expect(up(0, 0)).toBe(true); expect(up(LAP, 0)).toBe(false); });
  it('goes from 0.31 to 0.47 of Earth’s distance', () => { expect(path(0).au).toBeCloseTo(0.3075, 3); expect(path(LAP / 2).au).toBeCloseTo(0.4667, 3); expect(wide(0)).toBeGreaterThan(3.2); });
  it('sends the Sun backwards for about eight days', () => { let n = 0; for (let d = -20; d < 20; d += 0.1) if (pace(d) < 0) n++; expect(n / 10).toBeGreaterThan(6); expect(n / 10).toBeLessThan(10); expect(pace(LAP / 2)).toBeGreaterThan(3); });
  it('gives some places two sunrises', () => { expect(sunrises(0)).toBe(1); expect(sunrises(90)).toBe(2); let sets = 0; for (let d = LAP - 40; d < LAP + 40; d += 0.01) if (up(d, 90) && !up(d + 0.01, 90)) sets++; expect(sets).toBe(2); });
});
describe('Jupiter meets Saturn', () => {
  const of = (id: string) => meetings(MEETINGS.find((m) => m.id === id)!.ms, 220);
  it('came within a tenth of a degree in December 2020, though far apart', () => { const [m] = of('2020'); expect(new Date(m!.ms).toISOString().slice(0, 10)).toBe('2020-12-21'); expect(m!.apart).toBeCloseTo(0.1, 1); expect(m!.apart).toBeLessThan(0.12); expect(gap(m!.ms)).toBeGreaterThan(4.5); });
  it('was closer still in 1623, and wider in 2040', () => { const a = Math.min(...of('1623').map((m) => m.apart)); expect(a).toBeLessThan(0.11); const b = of('2040')[0]!; expect(new Date(b.ms).toISOString().slice(0, 7)).toMatch(/2040-1[01]/); expect(b.apart).toBeGreaterThan(1); });
  it('happened three times in 7 BC, never very close', () => { const l = of('bc'); expect(l.length).toBe(3); for (const m of l) { expect(m.apart).toBeGreaterThan(0.8); expect(m.apart).toBeLessThan(1.2); } expect(apart(MEETINGS[1].ms)).toBeLessThan(4); });
});
describe('squeezing', () => {
  it('makes a black hole of the Sun at 3 km and of the Earth at 9 mm', () => { expect(edge(1)).toBeCloseTo(2.95, 1); expect(edge(3.0035e-6) * 1e6).toBeCloseTo(8.87, 1); expect(slow(1, edge(1))).toBe(0); expect(escape(1, edge(1))).toBeCloseTo(299792, -1); });
  it('gives the known weights', () => { expect(pull(1, 695700)).toBeCloseTo(28, 0); expect(escape(3.0035e-6, 6371)).toBeCloseTo(11.2, 1); expect(spoon(1.4, 11)).toBeGreaterThan(2e9); expect(spoon(1, 6000)).toBeGreaterThan(5); expect(spoon(1, 6000)).toBeLessThan(20); });
});
