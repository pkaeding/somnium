import { describe, expect, it } from 'vitest';
import { ageIn, dayText, EARTH_KMS, evening, moonName, nextBirthday, noonOn, planetsUp, PLANET_YEARS, travelled, weekday, whereToLook, YEAR } from '../src/core/birthday';
import { sunAltitude } from '../src/core/search';

const TODAY = Date.UTC(2026, 11, 22);
describe('birthday sky', () => {
  it('accepts only real days in range', () => {
    expect(noonOn('1969-07-20', 0, TODAY)).toBe(Date.UTC(1969, 6, 20, 12)); expect(noonOn('2000-02-29', 0, TODAY)).not.toBeNull();
    for (const bad of ['2001-02-29', '1899-12-31', '2030-01-01', '', '20-1-1', '2000-13-01']) expect(noonOn(bad, 0, TODAY), bad).toBeNull();
    // Noon by the Sun, east and west.
    expect(noonOn('2000-06-01', 90, TODAY)).toBe(Date.UTC(2000, 5, 1, 6)); expect(noonOn('2000-06-01', -90, TODAY)).toBe(Date.UTC(2000, 5, 1, 18));
    expect(weekday('1969-07-20')).toBe('Sunday'); expect(weekday('2000-01-01')).toBe('Saturday');
  });
  it('waits for dark on the same evening, anywhere', () => {
    for (const [lat, lon] of [[40.4, -3.7], [-33.9, 151.2], [35.7, 139.7], [40.7, -74]] as const) {
      const n = noonOn('1990-03-15', lon, TODAY)!, e = evening(n, lat, lon);
      expect(sunAltitude('earth', lat, lon, e)).toBeLessThan(-12.9); expect(e - n).toBeGreaterThan(5 * 3600e3); expect(e - n).toBeLessThan(9 * 3600e3);
    }
    // Midsummer in Reykjavik never gets dark.
    const n = noonOn('1990-06-21', -21.9, TODAY)!; expect((evening(n, 64.1, -21.9) - n) / 3600e3).toBeCloseTo(11, 6);
  });
  it('knows some real evenings', () => {
    // The full Moon of 27 July 2018, eclipsed that evening; and the great meeting of Jupiter and Saturn in December 2020, low in the west.
    expect(moonName(evening(noonOn('2018-07-27', 0, TODAY)!, 51.5, 0))).toBe('Full moon');
    const up = planetsUp(evening(noonOn('2020-12-10', -3.7, TODAY)!, 40.4, -3.7), 40.4, -3.7); expect(up).toEqual(['mars', 'jupiter', 'saturn']);
    // Jupiter and Saturn in the south-west, Mars in the south-east.
    const look = whereToLook(evening(noonOn('2020-12-10', -3.7, TODAY)!, 40.4, -3.7), 40.4, -3.7); expect(look.az).toBeGreaterThan(170); expect(look.az).toBeLessThan(235); expect(look.alt).toBeGreaterThanOrEqual(24);
  });
  it('counts years elsewhere', () => {
    const mars = PLANET_YEARS.find((p) => p.id === 'mars')!, birth = Date.UTC(2000, 0, 1), days = (TODAY - birth) / 864e5;
    expect(ageIn(days, YEAR)).toBeCloseTo(26.97, 1); expect(ageIn(days, mars.days)).toBeCloseTo(14.34, 1);
    const n = nextBirthday(birth, TODAY, mars.days); expect(n.age).toBe(15); expect(n.ms).toBeGreaterThan(TODAY); expect(n.ms - TODAY).toBeLessThan(mars.days * 864e5); expect(dayText(n.ms)).toMatch(/^2028-/);
    // Once round the Sun is about 940 million km.
    expect(travelled(YEAR, EARTH_KMS) / 1e6).toBeCloseTo(940, -1);
  });
});
