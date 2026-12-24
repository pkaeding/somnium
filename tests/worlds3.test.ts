import { describe, expect, it } from 'vitest';
import { knock, longDay, overhead, sunUp } from '../src/core/tipped';
import { AIRS, fall, flap, LEGS, likeJump, steady, timeDown } from '../src/core/titan';
import { build, gain, left, SATURN5, stage } from '../src/core/rocket';
import { ANDROMEDA, beat, distance, ragged, suns } from '../src/core/cepheid';
const [earth, titan, mars] = AIRS as [typeof AIRS[0], typeof AIRS[0], typeof AIRS[0]];
describe('Uranus on its side', () => {
  it('turned its south pole to the Sun in 1986, its middle in 2007, its north in 2028', () => { expect(overhead(1986.05)).toBeCloseTo(-82.23, 1); expect(Math.abs(overhead(2007.05))).toBeLessThan(1); expect(overhead(2028.06)).toBeGreaterThan(82); });
  it('gives each pole 42 years of day', () => { expect(longDay(89.9)).toBeGreaterThan(41); expect(longDay(89.9)).toBeLessThan(43); expect(longDay(0)).toBe(0); expect(sunUp(0, 2010)).toBeCloseTo(0.5); });
  it('is tipped over by an Earth, not by a Moon', () => { const k = knock(1, 0.53); expect(k.tilt).toBeGreaterThan(94); expect(k.tilt).toBeLessThan(101); expect(k.hours).toBeCloseTo(17.2, 0); expect(knock(0.0123, 0.9).tilt).toBeLessThan(3); expect(knock(3, 0).tilt).toBe(0); });
});
describe('falling on Titan', () => {
  it('lands you as softly as a jump off a wall', () => { expect(titan.rho).toBeGreaterThan(5); expect(steady('you', titan)).toBeCloseTo(7.7, 0); expect(likeJump(steady('you', titan))).toBeLessThan(3.5); expect(steady('you', earth)).toBeGreaterThan(40); });
  it('agrees with itself about time', () => { for (const a of AIRS) expect(fall('you', a, timeDown('you', a, 300)).down).toBeCloseTo(300, 3); const v = steady('drop', earth); expect(timeDown('drop', earth, 300)).toBeCloseTo(300 / v + (v * Math.LN2) / earth.g, 3); });
  it('lets you fly there, and nowhere else', () => { expect(flap(titan, 4).watts).toBeLessThan(LEGS); expect(flap(earth, 4).watts).toBeGreaterThan(LEGS); expect(flap(mars, 4).watts).toBeGreaterThan(LEGS); });
});
describe('rockets', () => {
  it('cannot reach orbit in one piece on kerosene', () => { expect(stage(1, 9.4, 3)).toBeNull(); expect(build(1, 9.4, 3, 2)!.reduce((a, b) => a + b, 1)).toBeCloseTo(51, 0); });
  it('gives each stage its share', () => { const s = build(5, 9.4, 3, 3)!; let v = 0; for (let i = 0; i < 3; i++) { const m = 5 + s.slice(i).reduce((a, b) => a + b, 0); v += 3 * Math.log(m / (m - s[i]! * 0.92)); } expect(v).toBeCloseTo(9.4); });
  it('adds up for the Moon rocket', () => { expect(left(0)).toBeCloseTo(2848); const v = SATURN5.reduce((s, _, i) => s + gain(i), 0); expect(v).toBeGreaterThan(11.5); expect(v).toBeLessThan(13); });
});
describe('beating stars', () => {
  it('put Delta Cephei near 900 light-years and Andromeda near 2.5 million', () => { expect(distance(3.95, 5.366)).toBeGreaterThan(800); expect(distance(3.95, 5.366)).toBeLessThan(1000); expect(distance(ANDROMEDA.mag, ANDROMEDA.days) / 1e6).toBeCloseTo(2.6, 0); expect(suns(40)).toBeGreaterThan(suns(5)); });
  it('brighten faster than they fade', () => { expect(beat(0)).toBeCloseTo(1); expect(beat(0.27)).toBeCloseTo(-1); expect(beat(1)).toBeCloseTo(1); });
  it('fold neatly only at the right beat', () => { let best = 10; for (let p = 10; p <= 60; p += 0.1) if (ragged(p) < ragged(best)) best = p; expect(best).toBeCloseTo(31.4, 0); expect(ragged(25)).toBeGreaterThan(2 * ragged(31.4)); });
});
