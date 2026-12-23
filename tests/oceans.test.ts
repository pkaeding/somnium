import { describe, expect, it } from 'vitest';
import { DEEPEST, EARTH_SEA, likeOnEarth, MOONS, pass, pressure, seaVolume, whereAt } from '../src/core/oceans';

const { europa, enceladus } = MOONS;
describe('oceans under the ice', () => {
  it('goes ice, sea, floor', () => {
    expect([0, 10, 60, 120].map((d) => whereAt(europa, d))).toEqual(['surface', 'ice', 'sea', 'floor']);
    expect(whereAt(enceladus, 10)).toBe('sea');
  });
  it('gets gravity from the mass and size of each moon', () => {
    expect(3202.7 / 1560.8 ** 2 * 1000).toBeCloseTo(europa.g, 2);
    expect(7.21 / 252.1 ** 2 * 1000).toBeCloseTo(enceladus.g, 2);
  });
  it('presses harder than our deepest trench on Europa, and gently on Enceladus', () => {
    expect(likeOnEarth(pressure(europa, europa.floor))).toBeGreaterThan(DEEPEST);
    expect(likeOnEarth(pressure(enceladus, enceladus.floor))).toBeLessThan(1000);
    expect(likeOnEarth(pressure(europa, 0))).toBe(0);
  });
  it('holds about twice the water of our seas on Europa', () => {
    expect(seaVolume(europa) / EARTH_SEA).toBeGreaterThan(1.5); expect(seaVolume(europa) / EARTH_SEA).toBeLessThan(2.5);
    expect(seaVolume(enceladus) / EARTH_SEA).toBeLessThan(0.05);
  });
  it('passes 49 km above the pole, the same on the way in and out', () => {
    expect(pass(0).height).toBeCloseTo(49); expect(pass(-30).height).toBeCloseTo(pass(30).height); expect(pass(60).height).toBeGreaterThan(200);
  });
});
