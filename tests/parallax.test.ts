import { describe, expect, it } from 'vitest';
import { coinKm, lyFromParallax, parallaxArcsec, swayed, swayLoop, widestDay } from '../src/core/parallax';
import { starDistPc, starPos } from '../src/core/stars';
import { DEG, LY_PER_PC } from '../src/core/units';
import { angle, norm, type Vec3 } from '../src/core/vec';
import { loadCatalog } from './helpers';

const NOW = Date.UTC(2026, 0, 1);
const { catalog, find } = loadCatalog();

describe('parallax', () => {
  it('matches the measured angles', () => {
    // Hipparcos (van Leeuwen 2007), arcseconds
    for (const [n, want] of [['Sirius', 0.3792], ['Vega', 0.1302], ['Procyon', 0.2846], ['Arcturus', 0.0888]] as const) {
      expect(parallaxArcsec(starDistPc(catalog, find(n))) / want, n).toBeCloseTo(1, 1);
    }
  });
  it('one parsec is one arcsecond, and the sum undoes itself', () => {
    expect(parallaxArcsec(1)).toBeCloseTo(1, 6);
    expect(lyFromParallax(parallaxArcsec(20))).toBeCloseTo(20 * LY_PER_PC, 4);
  });
  it('a 24 mm coin looks an arcsecond wide from 5 km', () => expect(coinKm(1)).toBeCloseTo(4.95, 1));
  it('the drawn loop is the real angle times the exaggeration', () => {
    const p = starPos(catalog, find('Sirius'));
    const real = parallaxArcsec(starDistPc(catalog, find('Sirius'))) / 3600;
    for (const k of [1, 1000]) {
      const loop = swayLoop(p, NOW, k);
      // Half the widest span. Earth's distance varies by 1.7 per cent, so allow for that.
      let span = 0;
      for (const a of loop) for (const b of loop) span = Math.max(span, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
      expect((span / 2 / DEG) / (real * k)).toBeCloseTo(1, 1);
      expect(angle(loop[0]!, loop.at(-1)!) / DEG).toBeLessThan(real * k * 0.02);
    }
  });
  it('nearer stars sway more, whatever the exaggeration', () => {
    const swing = (n: string) => { const p = starPos(catalog, find(n)); return angle(swayed(p, NOW, 5000), swayed(p, NOW + 182 * 86400000, 5000)); };
    expect(swing('Sirius')).toBeGreaterThan(swing('Vega'));
    expect(swing('Vega')).toBeGreaterThan(swing('Betelgeuse') * 5);
  });
  it('finds the day Earth is square to the star', () => {
    const d: Vec3 = norm([1, 0.4, -0.3]);
    const e = swayed([0, 0, 0], widestDay(d, NOW), 1);
    expect(Math.abs(e[0] * d[0] + e[1] * d[1] + e[2] * d[2])).toBeLessThan(0.02);
  });
});
