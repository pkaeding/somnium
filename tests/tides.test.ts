import { describe, expect, it } from 'vitest';
import { spin } from '../src/core/ephemeris';
import { lastNewMoon } from '../src/core/motion';
import { nextMoonPhase } from '../src/core/search';
import { pull, seaHeight, stretch, tideDay } from '../src/core/tides';
import { dot, len, perpendicular, scale } from '../src/core/vec';

const NOW = Date.UTC(2026, 11, 21, 22);
const HOUR = 3600000;
const earth = (ms: number) => spin('earth', ms);

describe('tides', () => {
  it('matches the textbook sizes: about 36 cm from the Moon and 16 cm from the Sun', () => {
    let moon = 0;
    for (let d = 0; d < 28; d++) moon += pull('moon', NOW + d * 24 * HOUR).height / 28;
    expect(moon).toBeGreaterThan(0.34);
    expect(moon).toBeLessThan(0.38);
    expect(pull('sun', Date.UTC(2027, 3, 3)).height).toBeCloseTo(0.164, 2);
  });
  it('rises on both sides at once and falls between', () => {
    const { dir } = pull('moon', NOW);
    const h = (v: typeof dir) => seaHeight(v, NOW, ['moon']);
    expect(h(dir)).toBeCloseTo(h(scale(dir, -1)), 12);
    expect(h(perpendicular(dir))).toBeCloseTo(-h(dir) / 2, 9);
  });
  it('stretches outward toward and away from the Moon, and squeezes at the sides', () => {
    const { dir, height } = pull('moon', NOW);
    expect(dot(stretch(dir, NOW, ['moon']), dir)).toBeCloseTo(2 * height, 9);
    expect(dot(stretch(scale(dir, -1), NOW, ['moon']), dir)).toBeCloseTo(-2 * height, 9);
    const side = perpendicular(dir);
    expect(dot(stretch(side, NOW, ['moon']), side)).toBeCloseTo(-height, 9);
    expect(len(stretch(side, NOW, ['moon']))).toBeCloseTo(height, 9);
  });
  it('comes twice a day, about 12 h 25 min apart', () => {
    // The equator, where the two daily tides are most alike.
    let sum = 0;
    let n = 0;
    for (let d = 0; d < 29; d++) {
      const { highs } = tideDay(NOW + d * 24 * HOUR, earth, 0, 0);
      expect(highs.length).toBeGreaterThanOrEqual(2);
      sum += highs[1]! - highs[0]!;
      n++;
    }
    expect(sum / n / HOUR).toBeCloseTo(12.42, 1);
  });
  it('is bigger at new and full moon than at the quarters', () => {
    const start = lastNewMoon(NOW) + 60000;
    const at = (deg: number) => tideDay(deg ? nextMoonPhase(start, deg) : start, earth, 0, 0).range;
    const [springs, neaps] = [(at(0) + at(180)) / 2, (at(90) + at(270)) / 2];
    expect(springs / neaps).toBeGreaterThan(1.7);
    expect(springs / neaps).toBeLessThan(3.5);
  });
});
