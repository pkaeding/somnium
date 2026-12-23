import { describe, expect, it } from 'vitest';
import { airTemp, clockAt, GALE, ROUND_THE_CLOCK, seasonAngle, seasonOf, SOL_MS, sunAway, whenSeason, WINDOW_DAYS } from '../src/core/marslife';
import { position, spin } from '../src/core/ephemeris';
import { altAz, bodyFrame } from '../src/core/observer';
import { dot, len, norm, scale } from '../src/core/vec';

describe('living on Mars', () => {
  it('reproduces the worked example of Allison and McEwen, 6 January 2000', () => {
    const t = Date.UTC(2000, 0, 6);
    expect(seasonAngle(t)).toBeCloseTo(277.186, 1);
    expect(clockAt(t, 0)).toBeCloseTo(23.9942, 2);
  });
  it('knows the published new years: 7 February 2021 and 26 December 2022', () => {
    expect(new Date(whenSeason(Date.UTC(2020, 11, 1), 0)).toISOString().slice(0, 10)).toBe('2021-02-07');
    expect(new Date(whenSeason(Date.UTC(2022, 10, 1), 0)).toISOString().slice(0, 10)).toBe('2022-12-26');
  });
  it('has seasons of the published lengths, 193, 179, 143 and 154 sols', () => {
    const t = whenSeason(Date.UTC(2026, 0, 1), 0), at = [0, 90, 180, 270].map((a) => whenSeason(t - 1000, a)), end = whenSeason(at[3]!, 0);
    const n = [...at.slice(1), end].map((x, i) => (x - at[i]!) / SOL_MS);
    [193.3, 178.6, 142.7, 154].forEach((v, i) => expect(Math.abs(n[i]! - v)).toBeLessThan(0.7));
  });
  it('agrees with the sky model on the Sun', () => {
    for (let k = 0; k < 12; k++) {
      const t = Date.UTC(2026, 0, 1) + k * 60 * 864e5 + k * 7e6; expect(sunAway(t)).toBeCloseTo(len(position('mars', t)), 2);
      const d = dot(norm(scale(position('mars', t), -1)), spin('mars', t).pole); expect(d).toBeCloseTo(Math.sin(25.19 / 57.2958) * Math.sin(seasonAngle(t) / 57.2958), 2);
      const f = bodyFrame('mars', t, GALE.lat, GALE.lon), p = altAz(f, scale(position('mars', t), -1)), h = clockAt(t, GALE.lon);
      expect(p.az < 180).toBe(h < 12.9 && (h < 11.1 || p.az < 180)); // morning Sun in the east; Sun time and mean time differ by up to 51 minutes
    }
  });
  it('has mild afternoons, bitter nights, and opposite seasons in the south', () => {
    expect(airTemp(15)).toBeCloseTo(0); expect(airTemp(5.5)).toBeCloseTo(-70); expect(airTemp(23.999)).toBeCloseTo(airTemp(0), 0);
    expect(seasonOf(100, false)).toBe('summer'); expect(seasonOf(100, true)).toBe('winter');
    expect(ROUND_THE_CLOCK).toBeGreaterThan(36); expect(ROUND_THE_CLOCK).toBeLessThan(37); expect(WINDOW_DAYS).toBeCloseTo(779.9, 0);
  });
});
