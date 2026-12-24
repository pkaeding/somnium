import { describe, expect, it } from 'vitest';
import { dayOut, leap, slip } from '../src/core/calendar';
describe('the calendar', () => {
  it('knows leap years', () => { expect([1900, 2000, 2024, 2026, 2100].map((y) => leap(y, 'gregorian'))).toEqual([false, true, true, false, false]); expect(leap(1900, 'julian')).toBe(true); });
  it('slips a day in 4, 128 and over 3,000 years', () => { expect(dayOut('none')).toBeCloseTo(4.13, 1); expect(dayOut('julian')).toBeCloseTo(128, 0); expect(dayOut('gregorian')).toBeGreaterThan(3000); });
  it('puts spring in winter without leap days, and early under the old rule', () => { expect(slip(400, 'none')).toBeCloseTo(96.9, 0); expect(slip(1200, 'julian')).toBeCloseTo(-9.4, 0); expect(Math.abs(slip(400, 'gregorian'))).toBeLessThan(0.2); });
});
