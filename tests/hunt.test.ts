import { describe, expect, it } from 'vitest';
import { covered, crossings, depth, dipFound, FOUND, hours, light, luck, scatter, speed, starCircle, TOOLS, wobble, wobbleFound, WORLDS } from '../src/core/hunt';

const w = (id: string) => WORLDS.find((x) => x.id === id)!;
const [small, space, best] = TOOLS as [typeof TOOLS[0], typeof TOOLS[0], typeof TOOLS[0]];
const YEAR = 365.25;

describe('hunting for planets', () => {
  it('gives the dips astronomers measure', () => {
    expect(depth(w('hd209458'))).toBeCloseTo(0.0144, 3); // Hubble: 1.444%
    expect(depth(w('trappist'))).toBeCloseTo(0.005, 3);
    expect(depth(w('jupiter')) * 100).toBeCloseTo(1.01, 1); expect(depth(w('earth')) * 1e6).toBeCloseTo(84, 0);
  });
  it('gives crossings of the right length', () => {
    expect(hours(w('hd209458'))).toBeGreaterThan(2.7); expect(hours(w('hd209458'))).toBeLessThan(3.4);
    expect(hours(w('earth'))).toBeCloseTo(13.1, 0); expect(hours(w('jupiter'))).toBeGreaterThan(29); expect(hours(w('trappist'))).toBeCloseTo(0.93, 1);
    expect(hours(w('51peg'))).toBe(0);
  });
  it('gives the wobbles astronomers measure', () => {
    expect(wobble(w('jupiter'))).toBeCloseTo(12.5, 0); expect(wobble(w('earth'))).toBeCloseTo(0.0895, 2);
    expect(wobble(w('51peg'))).toBeGreaterThan(50); expect(wobble(w('51peg'))).toBeLessThan(62);
    expect(starCircle(w('jupiter')) / 695700).toBeCloseTo(1.07, 1); // Jupiter swings the Sun by its own radius
  });
  it('dims only while the planet is in front, most in the middle', () => {
    for (const x of WORLDS.filter((q) => q.crosses)) {
      const half = hours(x) / 48 / x.period;
      expect(light(x, half * 1.05)).toBe(1); expect(light(x, half * 0.5)).toBeLessThan(1); expect(light(x, 0)).toBeLessThanOrEqual(light(x, half * 0.6)); expect(light(x, 0.5)).toBe(1);
      expect((1 - light(x, 0)) / depth(x)).toBeGreaterThan(0.9); expect((1 - light(x, 0)) / depth(x)).toBeLessThan(1.3);
    }
    for (let p = 0; p < 1; p += 0.01) expect(light(w('51peg'), p)).toBe(1);
  });
  it('covers all, some or none of the disc', () => {
    expect(covered(0, 0.1)).toBeCloseTo(0.01, 9); expect(covered(1.2, 0.1)).toBe(0); expect(covered(1, 0.1)).toBeGreaterThan(0.0045); expect(covered(1, 0.1)).toBeLessThan(0.005);
  });
  it('the star stands still against us in mid-crossing and comes toward us just after', () => {
    // After the crossing the planet moves away, so the star comes nearer.
    expect(speed(w('hd209458'), 0)).toBeCloseTo(0, 9); expect(speed(w('hd209458'), 0.25)).toBeLessThan(-70); expect(speed(w('hd209458'), 0.75)).toBeGreaterThan(70);
  });
  it('makes big close planets easy and another Earth very hard', () => {
    expect(dipFound(w('hd209458'), small, 30)).toBe(true); expect(wobbleFound(w('51peg'), small, 120)).toBe(true); expect(dipFound(w('51peg'), best, 4000)).toBe(false);
    expect(dipFound(w('earth'), small, 10 * YEAR)).toBe(false); expect(dipFound(w('earth'), space, 2 * YEAR)).toBe(false);
    expect(dipFound(w('earth'), best, 4 * YEAR)).toBe(true); expect(wobbleFound(w('earth'), space, 4 * YEAR)).toBe(false);
    expect(crossings(w('jupiter'), 10 * YEAR)).toBe(0); expect(1 / luck(w('earth'))).toBeCloseTo(215, 0);
  });
  it('has noise of about the right size, the same each time', () => {
    const v = Array.from({ length: 4000 }, (_, i) => scatter(i)), m = v.reduce((a, b) => a + b) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
    expect(Math.abs(m)).toBeLessThan(0.08); expect(sd).toBeCloseTo(1, 1); expect(scatter(7)).toBe(scatter(7));
  });
  it('counts most planets as found by dips', () => expect(FOUND.dips / FOUND.all).toBeCloseTo(0.74, 2));
});
