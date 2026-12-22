import { describe, expect, it } from 'vitest';
import { flatSun, jupiterGap, late, moonDistance, moonNight, nearest, onSun, shadows, sunDistance, sunTruth, TAHITI, TRANSIT, VARDO } from '../src/core/ladder';
import { KM_PER_AU } from '../src/core/units';

describe('the ladder of measurements', () => {
  it('gets the size of Earth from two shadows, wherever the second stick stands', () => {
    for (const lat of [31.2, 45, 60]) { const s = shadows(2026, lat); expect(s.well).toBeLessThan(1); expect(s.round).toBeGreaterThan(39000); expect(s.round).toBeLessThan(41000); }
    expect(shadows(2026, 31.2).stick).toBeGreaterThan(7); expect(shadows(2026, 31.2).stick).toBeLessThan(8.3);
  });
  it('catches out a flat Earth: its Sun would have to be at several heights at once', () => {
    const [a, b] = [shadows(2026, 31.2), shadows(2026, 65)];
    expect(flatSun(a.walk, a.stick) / flatSun(b.walk, b.stick)).toBeGreaterThan(1.1);
  });
  it('finds the Moon from Berlin and Cape Town', () => {
    const m = moonDistance(moonNight(Date.UTC(2026, 11, 21)));
    expect(m.shift).toBeGreaterThan(0.8); expect(m.shift).toBeLessThan(1.6);
    expect(m.km / m.truth).toBeCloseTo(1, 4); expect(m.km).toBeGreaterThan(350000); expect(m.km).toBeLessThan(410000);
  });
  it('finds the Sun from the transit of 1769', () => {
    for (const s of [VARDO, TAHITI]) expect(Math.hypot(...onSun(s, TRANSIT))).toBeLessThan(1);
    // The transit lasted about six hours in all.
    expect(Math.hypot(...onSun(VARDO, TRANSIT - 4 * 3600e3))).toBeGreaterThan(1); expect(Math.hypot(...onSun(VARDO, TRANSIT + 4 * 3600e3))).toBeGreaterThan(1);
    const d = sunDistance(TRANSIT);
    expect(d.share).toBeCloseTo(0.285, 2); expect(d.gap).toBeGreaterThan(20); expect(d.gap).toBeLessThan(50);
    expect(d.km / sunTruth(TRANSIT)).toBeCloseTo(1, 2);
  });
  it('makes Io’s eclipses about 16 minutes late at the far side, which gives the speed of light', () => {
    const n = nearest(Date.UTC(2026, 11, 21)), far = n + 199 * 86400e3;
    expect(late(n, n)).toBe(0); expect(late(far, n)).toBeGreaterThan(14.5); expect(late(far, n)).toBeLessThan(18);
    expect(((jupiterGap(far) - jupiterGap(n)) * KM_PER_AU) / (late(far, n) * 60)).toBeCloseTo(299792, -1);
  });
});
