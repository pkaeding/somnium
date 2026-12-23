import { describe, expect, it } from 'vitest';
import { above, air, circular, escape, horizon, lines, nearestStop, STOPS, thrown } from '../src/core/edge';
describe('the edge of space', () => {
  it('matches the standard atmosphere', () => { expect(air(8.85).pressure / 101325).toBeCloseTo(0.31, 1); expect(air(19.2).pressure / 6260).toBeCloseTo(1, 1); expect(air(11).kelvin).toBeCloseTo(216.7, 0); expect(air(85.99).pressure / 0.373).toBeCloseTo(1, 1); expect(above(100)).toBeLessThan(1e-6); let last = Infinity; for (let k = 0; k < 500; k++) { const p = air(k).pressure; expect(p).toBeLessThan(last); last = p; } });
  it('sinks the horizon as you climb', () => { expect(horizon(11).away).toBeCloseTo(374, -1); expect(horizon(415).dip).toBeCloseTo(20, 0); });
  it('has its stops in order', () => { expect(STOPS.map((s) => s.km)).toEqual(STOPS.map((s) => s.km).sort((a, b) => a - b)); expect(nearestStop(9)!.name).toBe('Everest'); expect(nearestStop(65)).toBeNull(); expect(lines(90)).toContain('United States'); });
  it('falls back, goes round, or never returns, by speed', () => {
    expect(thrown(3).ends).toBe('lands'); expect(thrown(7).along).toBeGreaterThan(thrown(5).along); const o = thrown(circular(200)); expect(o.ends).toBe('orbits'); expect(o.minutes).toBeCloseTo(88.4, 0); expect(o.high).toBeLessThan(205); expect(thrown(9.5).ends).toBe('orbits'); expect(thrown(9.5).high).toBeGreaterThan(5000); expect(thrown(11.2).ends).toBe('leaves'); expect(escape(200)).toBeCloseTo(11.0, 1);
  });
});
