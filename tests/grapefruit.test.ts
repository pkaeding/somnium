import { describe, expect, it } from 'vitest';
import { apart, cityYears, FAR_SIDE_KM, fits, LIGHT_MODEL, long, LY_MODEL_KM, NEIGHBOURS, STOPS, travel } from '../src/core/grapefruit';
import { CITIES } from '../src/data/places';

const [madrid, york] = [CITIES[0]!, CITIES[1]!];
describe('the Sun as a grapefruit', () => {
  it('keeps every ratio of the real thing', () => {
    const earth = STOPS.find((s) => s.id === 'earth')!;
    expect(0.12 / earth.wide).toBeCloseTo(109.2, 0); // the Sun is 109 Earths wide
    expect(earth.at / LIGHT_MODEL).toBeCloseTo(499, 0); // light takes 499 seconds to reach us
    expect((2 * Math.atan(0.06 / earth.at) * 180) / Math.PI).toBeCloseTo(0.533, 2); // and it looks as wide as the real Sun
    expect(STOPS.map((s) => s.at)).toEqual([...STOPS.map((s) => s.at)].sort((a, b) => a - b));
  });
  it('makes a light-year about 816 km, and light slower than a stroll', () => {
    expect(LY_MODEL_KM).toBeCloseTo(816, 0);
    expect(LIGHT_MODEL * 100).toBeCloseTo(2.59, 1);
  });
  it('writes lengths in units that suit', () => {
    expect([long(0.0011), long(0.0121), long(0.12), long(12.9), long(388), long(2230), long(3.4649e6)]).toEqual(['1.1 mm', '1.2 cm', '12 cm', '12.9 m', '388 m', '2.2 km', '3,460 km']);
  });
  it('measures over the ground as maps do', () => {
    expect(apart(madrid, york)).toBeGreaterThan(5730); expect(apart(madrid, york)).toBeLessThan(5800); // published: 5,768 km
    for (const b of [0, 77, 190, 300]) expect(apart(madrid, travel(madrid, b, 3464))).toBeCloseTo(3464, 3);
    expect(travel({ lat: 0, lon: 0 }, 90, FAR_SIDE_KM / 2).lon).toBeCloseTo(90);
    expect(cityYears(madrid, CITIES)[0]!.place.name).toBe('London');
  });
  it('has room on Earth for Altair and not for Vega', () => {
    expect(NEIGHBOURS.filter((n) => !fits(n)).map((n) => n.name)).toEqual(['Vega']);
  });
});
