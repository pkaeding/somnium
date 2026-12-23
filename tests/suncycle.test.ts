import { describe, expect, it } from 'vitest';
import { activity, births, cycleAt, CYCLES, inside, lap, spots, wander } from '../src/core/suncycle';
const at = (y: number, m = 0) => Date.UTC(y, m, 15);
describe('the Sun’s beat', () => {
  it('passes through the measured highs and lows', () => { expect(activity(at(1958, 2))).toBeCloseTo(285, 0); expect(activity(at(2008, 11))).toBeCloseTo(2.2, 0); expect(activity(at(2024, 9))).toBeCloseTo(161, 0); for (const c of CYCLES) { const y = (c.end - c.start) / 864e5 / 365.25; expect(y).toBeGreaterThan(8.9); expect(y).toBeLessThan(13.7); } });
  it('is on the way down in 2026, near the published 100 for February', () => { expect(Math.abs(activity(at(2026, 1)) - 99.8)).toBeLessThan(15); expect(cycleAt(at(2026)).n).toBe(25); });
  it('turns fastest in the middle: about 27 days, and slower toward the poles', () => { expect(lap(0)).toBeCloseTo(26.9, 0); expect(lap(60)).toBeGreaterThan(30); });
  it('makes as many groups as the number calls for, and the same ones each time', () => {
    const mean = (t: number) => { let n = 0; for (let k = 0; k < 60; k++) n += spots(t + k * 5 * 864e5).facing; return n / 60; };
    expect(mean(at(1957, 9))).toBeGreaterThan(9); expect(mean(at(1957, 9))).toBeLessThan(32); expect(mean(at(2008, 8))).toBeLessThan(1.5); expect(spots(at(2026)).list).toEqual(spots(at(2026)).list);
  });
  it('starts each cycle far from the equator and ends close to it', () => {
    const mean = (y: number) => { const g = Array.from({ length: 300 }, (_, i) => births(Math.floor(at(y) / 864e5) + i)).flat(); return g.reduce((s, x) => s + Math.abs(x.lat), 0) / g.length; };
    expect(mean(1998)).toBeGreaterThan(18); expect(mean(2005)).toBeLessThan(13);
  });
  it('is hottest and densest in the middle', () => { expect(inside(0).heat).toBeCloseTo(15.7); expect(inside(0.71).heat).toBeLessThan(2.5); expect(inside(0.1).zone).toBe('core'); expect(inside(1).density).toBeLessThan(1e-5); const w = wander(); expect(Math.hypot(...w.at(-1)!)).toBeGreaterThan(1.5); });
});
