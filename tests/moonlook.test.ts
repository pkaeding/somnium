import { describe, expect, it } from 'vitest';
import { airmass, airTint, moonLook, moonriseNight, PUNCH_DEG } from '../src/core/moonlook';
import { sunAltitude } from '../src/core/search';
import { CITIES } from '../src/data/places';

const NOW = Date.UTC(2026, 11, 21, 22);

describe('how the Moon looks from the ground', () => {
  it('stays between the known extremes of width, and always fits a punched hole', () => {
    for (let d = 0; d < 400; d += 0.7) {
      const m = moonLook(NOW + d * 86400000, 48, 11);
      expect(m.width).toBeGreaterThan(0.48);
      expect(m.width).toBeLessThan(0.571);
      expect(m.width).toBeLessThan(PUNCH_DEG);
    }
  });
  it('looks through one airmass overhead, two at 30 degrees and about 38 at the horizon', () => {
    expect(airmass(90)).toBeCloseTo(1, 2);
    expect(airmass(30)).toBeCloseTo(2, 1);
    expect(airmass(0)).toBeCloseTo(37.9, 0);
    expect(airmass(-5)).toBe(airmass(0));
  });
  it('reddens low light and leaves high light alone', () => {
    expect(airTint(90).every((c) => Math.abs(c - 1) < 0.01)).toBe(true);
    const [r, g, b] = airTint(3);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b * 1.5);
  });
});

describe('a night to watch the Moon rise', () => {
  it.each(CITIES.filter((c) => c.lat < 80).map((c) => [c.name, c] as const))('exists for %s, in twilight, and ends with a nearer Moon', (_, c) => {
    const n = moonriseNight(NOW, c.lat, c.lon)!;
    expect(n).not.toBeNull();
    const [low, rise, high] = [n.low, n.rise, n.high].map((t) => moonLook(t, c.lat, c.lon)) as [ReturnType<typeof moonLook>, ReturnType<typeof moonLook>, ReturnType<typeof moonLook>];
    expect(low.alt).toBeGreaterThan(0);
    expect(low.alt).toBeLessThan(1);
    expect(rise.alt).toBeCloseTo(3, 0);
    expect(high.alt).toBeGreaterThan(15);
    const sun = sunAltitude('earth', c.lat, c.lon, n.rise);
    expect(sun).toBeLessThan(1);
    expect(sun).toBeGreaterThan(-13);
    expect(rise.az).toBeLessThan(180);
    // The Moon's own drift nearer or farther in half a night is much smaller than Earth's radius.
    if (high.alt > 45) expect(high.width).toBeGreaterThan(rise.width);
    expect(high.width / rise.width).toBeLessThan(1.025);
  });
  it('gives up near the pole instead of hanging', () => {
    expect(moonriseNight(NOW, 89.9, 0)).toBeNull();
  });
});
