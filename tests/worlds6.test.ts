import { describe, expect, it } from 'vitest';
import { FUELS, LOST, MIDDLE, step, TONNES, YOU } from '../src/core/burning';
import { ALL, hoursAt, PATCHES, SEEN, showing, WAIT_HOURS } from '../src/core/deepfield';
import { between, cloud, days, left, pitch, TONNES as DUG } from '../src/core/goldsmith';
import { away, CIRCLERS, speed, spot, weigh } from '../src/core/heart';
import { len } from '../src/core/vec';
describe('the middle of the Galaxy', () => {
  const S2 = CIRCLERS[0]!;
  it('sends S2 past at 120 AU and nearly 3% of light speed in May 2018', () => { expect(away(S2, 2018.379)).toBeCloseTo(119.8, 0); expect(speed(S2, 2018.379)).toBeGreaterThan(7500); expect(speed(S2, 2018.379)).toBeLessThan(7900); expect(speed(S2, 2010.35)).toBeLessThan(700); });
  it('gives the same weight whichever star you use', () => { for (const c of CIRCLERS) { expect(weigh(c) / 4.3e6, c.id).toBeGreaterThan(0.93); expect(weigh(c) / 4.3e6, c.id).toBeLessThan(1.07); } });
  it('brings each star back after one lap, at the right distance', () => { for (const c of CIRCLERS) { const a = spot(c, 2020), b = spot(c, 2020 + c.years); a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6)); expect(len(a) * 8277).toBeCloseTo(away(c, 2020), 3); } });
  it('puts S2 north of the middle when it is farthest', () => { const p = spot(S2, 2010.35); expect(p[1]).toBeGreaterThan(0.15); });
});
describe('what the Sun burns', () => {
  it('would last thousands, millions or billions of years', () => { expect(FUELS[0].years).toBeCloseTo(4940, -2); expect(FUELS[1].years / 1e6).toBeCloseTo(31, 0); expect(FUELS[2].years / 1e9).toBeGreaterThan(9.5); expect(FUELS[2].years / 1e9).toBeLessThan(11.5); });
  it('loses 0.7% of the weight, four million tonnes a second, more gently than you do', () => { expect(LOST).toBeCloseTo(0.0071, 4); expect(TONNES / 1e6).toBeCloseTo(4.26, 1); expect(YOU).toBeGreaterThan(MIDDLE); });
  it('has three joins', () => { expect(step(0)).toEqual({ n: 0, f: 0 }); expect(step(1.5)).toEqual({ n: 1, f: 0.5 }); expect(step(3).n).toBe(2); });
});
describe('the deep field', () => {
  it('is one of 26 million patches', () => { expect(PATCHES / 1e6).toBeCloseTo(25.8, 0); expect(ALL / 1e9).toBeGreaterThan(200); });
  it('fills up as you wait', () => { expect(showing(0)).toBe(0); expect(showing(hoursAt(1))).toBe(SEEN); expect(hoursAt(1)).toBeCloseTo(WAIT_HOURS); expect(showing(10)).toBeGreaterThan(showing(1)); });
});
describe('two neutron stars', () => {
  it('hum at 24 a second with 100 seconds to go, 400 km apart', () => { expect(pitch(100)).toBeCloseTo(24, 0); expect(between(100)).toBeGreaterThan(380); expect(between(100)).toBeLessThan(420); expect(pitch(1)).toBeGreaterThan(100); expect(between(0)).toBeCloseTo(22, 1); });
  it('run on a slider that slows near the crash', () => { expect(left(-1)).toBe(100); expect(left(0.5)).toBe(0); expect(days(1)).toBe(10); expect(days(-1)).toBe(0); expect(cloud(1)).toBeCloseTo(43, 0); });
  it('made far more gold than people ever dug up', () => { expect(DUG).toBeGreaterThan(190000); expect(DUG).toBeLessThan(205000); });
});
