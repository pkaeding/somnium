import { describe, expect, it } from 'vitest';
import { front, speedOf, STORM, STORMS, warning } from '../src/core/storms';
import { STORM_YEARS } from '../src/data/storms';

describe('solar storms', () => {
  it('moves the 1859 cloud at its published pace', () => {
    // 17.5 hours over one Earth-Sun distance is close to 2,400 km a second.
    expect(speedOf(STORM('carrington'))).toBeGreaterThan(2300); expect(speedOf(STORM('carrington'))).toBeLessThan(2450);
    for (const s of STORMS) { expect(front(s, s.hours)).toBe(1); expect(warning(s)).toBeGreaterThan(8); expect(warning(s)).toBeLessThan(65); }
  });
  it('has every year since 1932, and the known peaks and lulls', () => {
    STORM_YEARS.forEach(([y], i) => expect(y).toBe(1932 + i));
    const y = (n: number) => STORM_YEARS[n - 1932]!;
    expect(y(1989)[1]).toBeGreaterThan(y(2009)[1]); expect(y(2009)[1]).toBe(0);
    expect(y(1958)[2]!).toBeGreaterThan(200); expect(y(2009)[2]!).toBeLessThan(75); expect(y(1940)[2]).toBeNull();
  });
});
