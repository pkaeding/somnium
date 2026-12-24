import { describe, expect, it } from 'vitest';
import { listed, rule, WORLDS } from '../src/core/planethood';
import { APART, BIG, DIM, dipHours, light, magnitude, overlap, TILT } from '../src/core/wink';
import { between, lap, place, SUN, turn } from '../src/core/arms';
import { along, trip, yearsTo } from '../src/core/voyage';
describe('what counts as a planet', () => {
  it('puts a wide gap between planets and dwarfs', () => { const r = (id: string) => { const w = WORLDS.find((x) => x.id === id)!; return rule(w.weight, w.au); }; expect(r('mars')).toBeCloseTo(54, 0); expect(r('earth')).toBe(807); expect(r('pluto')).toBeCloseTo(0.028, 3); expect(r('eris')).toBeCloseTo(0.02, 2); expect(r('ceres')).toBeCloseTo(0.04, 2); });
  it('counts them year by year', () => { for (const [y, n] of [[1770, 6], [1790, 7], [1820, 11], [1851, 23], [1900, 8], [1950, 9], [2026, 8]] as const) expect(listed(y).length).toBe(n); });
});
describe('Algol', () => {
  it('shares discs properly', () => { expect(overlap(1, 1, 2)).toBe(0); expect(overlap(1, 3, 0.5)).toBeCloseTo(Math.PI); expect(overlap(1, 1, 0)).toBeCloseTo(Math.PI); });
  it('dips from 2.1 to about 3.4 for about ten hours, from sizes alone', () => { expect(magnitude(0.25, TILT)).toBeCloseTo(2.1); expect(magnitude(0, TILT)).toBeGreaterThan(3); expect(magnitude(0, TILT)).toBeLessThan(3.8); expect(dipHours(TILT)).toBeGreaterThan(8.5); expect(dipHours(TILT)).toBeLessThan(11.5); });
  it('has a shallow second dip, and none if we see it from higher up', () => { expect(light(0.5, TILT)).toBeLessThan(1); expect(light(0.5, TILT)).toBeGreaterThan(0.95); const clear = (Math.asin((BIG.r + DIM.r) / APART) * 180) / Math.PI; expect(light(0, clear + 1)).toBe(1); });
});
describe('spiral arms', () => {
  it('takes the Sun round in about 220 million years, and outer stars longer', () => { expect(lap(SUN)).toBeCloseTo(219, -1); expect(turn(10)).toBeGreaterThan(2 * turn(30)); });
  it('crowds stars in the arms and thins them between', () => { let hi = 0, lo = 9, sum = 0; for (let i = 0; i < 360; i++) { const c = place(SUN, (i * Math.PI) / 180, 0, 0.12).crowd; hi = Math.max(hi, c); lo = Math.min(lo, c); sum += 1 / c; } expect(hi).toBeGreaterThan(2); expect(lo).toBeLessThan(0.7); expect(sum / 360).toBeCloseTo(1, 1); expect(place(SUN, 1, 5, 0).crowd).toBe(1); });
  it('lets a star through an arm and out again', () => { const c = Array.from({ length: 60 }, (_, i) => place(SUN, 0, (i * between(SUN)) / 60, 0.12).crowd); expect(Math.max(...c)).toBeGreaterThan(2); expect(Math.min(...c)).toBeLessThan(0.7); });
});
describe('voyages', () => {
  it('gives the known times at one gravity', () => { expect(trip(4.2465, 1).ship).toBeCloseTo(3.55, 1); expect(trip(4.2465, 1).earth).toBeCloseTo(5.9, 1); expect(trip(2.5e6, 1).ship).toBeCloseTo(28.6, 0); expect(trip(2.5e6, 1).earth / 2.5e6).toBeCloseTo(1, 4); });
  it('starts, turns half way, and stops', () => { const m = along(40.7, 1, 0.5), e = along(40.7, 1, 1); expect(m.way).toBeCloseTo(0.5); expect(m.speed).toBeCloseTo(trip(40.7, 1).top); expect(e.way).toBeCloseTo(1); expect(e.speed).toBeCloseTo(0); expect(e.earth).toBeCloseTo(trip(40.7, 1).earth); expect(along(40.7, 1, 0).way).toBeCloseTo(0); });
  it('makes Voyager take some 75,000 years', () => { expect(yearsTo(4.2465, 17)).toBeCloseTo(74900, -3); });
});
