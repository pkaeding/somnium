import { describe, expect, it } from 'vitest';
import { AWAY, FLOAT, HIGH, HUMP, load, plane, pull, PULL_UP, R, radius, ROUND, shot, START } from '../src/core/cannon';
describe('falling round the Earth', () => {
  it('has the real speeds and pull at 400 km', () => { expect(ROUND).toBeCloseTo(7.67, 2); expect(AWAY).toBeCloseTo(10.85, 2); expect(pull(HIGH)).toBeCloseTo(0.885, 3); });
  it('lands, goes round, or leaves', () => { expect(shot(4).fate).toBe('lands'); expect(shot(ROUND).fate).toBe('round'); expect(shot(ROUND).minutes).toBeCloseTo(92.4, 0); expect(shot(10).top).toBeGreaterThan(10000); expect(shot(11).fate).toBe('away'); });
  it('lands where the path meets the ground', () => { for (const v of [1, 3, 6, 7.4]) expect(radius(v, shot(v).reach / R)).toBeCloseTo(R, 3); expect(radius(ROUND, 2)).toBeCloseTo(START, 6); });
  it('flies a smooth hump with no weight at the top', () => { expect(load(HUMP / 2)).toBe(0); expect(load(1)).toBeGreaterThan(1); for (const t of [PULL_UP, PULL_UP + FLOAT, HUMP]) expect(plane(t - 1e-6)[1]).toBeCloseTo(plane(t + 1e-6)[1], 4); const h = 0.01, t = HUMP / 2; expect((plane(t + h)[1] - 2 * plane(t)[1] + plane(t - h)[1]) / h ** 2).toBeCloseTo(-9.81e-3, 6); });
});
