import { describe, expect, it } from 'vitest';
import { APPROACH, ARRIVE, blow, closest, CRAFT, EARTH_KM, flyby, gap, massOf, NEEDED, perPush, plan, pushed, rock, shove, SPEED, warningNeeded } from '../src/core/deflect';
import { position } from '../src/core/ephemeris';
import { orbitState } from '../src/core/kepler';
import { cross, dist, len, norm } from '../src/core/vec';
const [dart, heavy, tug] = CRAFT as [any, any, any];
describe('moving an asteroid', () => {
  it('meets the Earth on the day, on a path like those of real near-Earth rocks', () => { expect(dist(orbitState(rock, 0).r, position('earth', ARRIVE))).toBeLessThan(1e-9); expect(rock.a).toBeGreaterThan(1.1); expect(rock.a).toBeLessThan(2); expect(rock.e).toBeLessThan(0.6); });
  it('agrees with DART: a 151 m rock moved by about 2.7 mm/s', () => { expect(shove(dart, 151)).toBeGreaterThan(2.2); expect(shove(dart, 151)).toBeLessThan(3.4); expect(massOf(151)).toBeCloseTo(4.3e9, -8); });
  it('moves it several times as far as the speed alone would', () => { const y = rock.a ** 1.5 * 6, plain = y * 3.156e7 / 1e6; const r = gap(pushed(y, 1), 0) / plain; expect(r).toBeGreaterThan(2); expect(r).toBeLessThan(7); expect(gap(pushed(5, 1), -5 * 365.25)).toBeLessThan(0.01); });
  it('does better with more warning, and scales with the push', () => { expect(len(perPush(10))).toBeGreaterThan(3 * len(perPush(2))); expect(plan(dart, 2, 140, 8).mms).toBeCloseTo(2 * plan(dart, 1, 140, 8).mms); expect(warningNeeded(heavy, 1, 140)!).toBeLessThan(warningNeeded(dart, 1, 140) ?? 99); expect(warningNeeded(dart, 1, 1000)).toBeNull(); expect(plan(tug, 1, 140, 15).mms).toBeGreaterThan(5); });
  it('lets Earth pull it in: the needed miss is wider than Earth', () => {
    expect(closest(NEEDED)).toBeCloseTo(EARTH_KM, 3); expect(NEEDED).toBeGreaterThan(EARTH_KM * 1.2);
    const side = norm(cross(APPROACH, [0, 1, 0])), near = (b: number) => Math.min(...flyby(side.map((x) => x * b) as any).map((p) => len(p.r)));
    expect(Math.abs(near(20000) - closest(20000))).toBeLessThan(150); expect(near(NEEDED * 0.9)).toBeLessThan(EARTH_KM); expect(SPEED).toBeCloseTo(10.7, 0);
  });
  it('knows when a blow is too hard', () => { expect(blow(dart, 151)).toBeLessThan(5); expect(blow(heavy, 50)).toBeGreaterThan(1000); });
});
