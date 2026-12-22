import { describe, expect, it } from 'vitest';
import { earthAt, earthPhase, earthWidth, goodNight, HOMES, lastSunrise, nextCover, nextTurn, phaseName, sunrise, sunUp, wander, WIDER } from '../src/core/dream';
import { nextMoonPhase } from '../src/core/search';

const DAY = 86400e3, NOW = Date.UTC(2026, 11, 21, 22);
const [near, edge, far] = HOMES as [typeof HOMES[0], typeof HOMES[0], typeof HOMES[0]];

describe('living on the Moon', () => {
  it('Earth hardly moves from the near side, bobs over the edge, and never shows on the far side', () => {
    const [n, e, f] = [near, edge, far].map((h) => wander(h, NOW));
    expect(n!.low).toBeGreaterThan(30); expect(n!.high).toBeLessThan(60); expect(n!.high - n!.low).toBeLessThan(18);
    expect(e!.low).toBeLessThan(-2); expect(e!.high).toBeGreaterThan(2);
    expect(f!.high).toBeLessThan(-75);
  });
  it('a day there lasts about a month, half of it dark', () => {
    for (const h of HOMES) {
      const up = sunrise(h, NOW), down = nextTurn(h, up + 60e3), again = sunrise(h, down.ms + 60e3);
      expect(down.rises).toBe(false);
      expect((down.ms - up) / DAY).toBeGreaterThan(14); expect((down.ms - up) / DAY).toBeLessThan(15.6);
      expect((again - up) / DAY).toBeCloseTo(29.5, 0);
    }
  });
  it('Earth’s phases are the opposite of the Moon’s', () => {
    expect(earthPhase(nextMoonPhase(NOW, 0)).lit).toBeGreaterThan(0.99); expect(earthPhase(nextMoonPhase(NOW, 180)).lit).toBeLessThan(0.01);
    expect(phaseName(earthPhase(nextMoonPhase(NOW, 0)))).toBe('Full Earth'); expect(phaseName(earthPhase(nextMoonPhase(NOW, 90)))).toBe('Half Earth');
    // From new moon to full moon the Moon grows, so Earth shrinks.
    expect(earthPhase(nextMoonPhase(NOW, 90)).growing).toBe(false);
  });
  it('Earth looks 3.7 times as wide as our Moon, about two degrees', () => {
    expect(WIDER).toBeCloseTo(3.67, 1); expect(earthWidth(NOW)).toBeGreaterThan(1.75); expect(earthWidth(NOW)).toBeLessThan(2.1);
  });
  it('counts the month from the sunrise before', () => {
    for (const h of HOMES) for (const d of [0, 9, 20, 29]) { const t = NOW + d * DAY, up = lastSunrise(h, t); expect(t - up).toBeGreaterThanOrEqual(0); expect((t - up) / DAY).toBeLessThan(30.5); }
  });
  it('Earth next hides the whole Sun at the end of 2028', () => {
    const t = nextCover(NOW);
    expect(new Date(t).toISOString().slice(0, 10)).toBe('2028-12-31');
    expect(Math.abs(earthAt(near, t).alt - sunUp(near, t))).toBeLessThan(0.7);
  });
  it('finds a dark night with a bright Earth to start on', () => {
    for (const h of HOMES) { const t = goodNight(h, NOW); expect(sunUp(h, t)).toBeLessThan(-19); if (h !== far) expect(earthAt(h, t).alt).toBeGreaterThan(0); }
  });
});
