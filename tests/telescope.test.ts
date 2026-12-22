import { describe, expect, it } from 'vitest';
import { position } from '../src/core/ephemeris';
import { sunAltitude } from '../src/core/search';
import { bestTonight, cameraFov, faintest, instrument, INSTRUMENTS, lightGain, moonWidths } from '../src/core/telescope';
import { deepPos } from '../src/data/deepsky';

const NOW = Date.UTC(2026, 11, 21, 22);
describe('telescope', () => {
  it('has instruments whose numbers agree with each other', () => {
    for (const i of INSTRUMENTS) {
      expect(i.power * i.field, i.id).toBeGreaterThan(49);
      expect(i.power * i.field, i.id).toBeLessThan(70);
      // The beam leaving the eyepiece is no wider than the eye, and not uselessly thin.
      expect(i.lens / i.power).toBeLessThanOrEqual(7);
      expect(i.lens / i.power).toBeGreaterThan(0.5);
    }
  });
  it('gathers light by area', () => {
    expect(lightGain(instrument('eyes'))).toBe(1);
    expect(lightGain(instrument('small'))).toBeCloseTo(100, 5);
    expect(lightGain(instrument('big'))).toBeGreaterThan(800);
    expect(faintest(instrument('eyes'))).toBeCloseTo(6.5, 6);
    expect(faintest(instrument('big'))).toBeCloseTo(13.8, 1);
  });
  it('fits the field to the circle', () => {
    expect(cameraFov(1, 500, 500)).toBeCloseTo(1, 6);
    expect(cameraFov(0.5, 400, 800)).toBeCloseTo(1, 3);
  });
  it('magnifies: Jupiter at 70 times looks wider than the Moon does', () => {
    expect(moonWidths(0.52, instrument('eyes'))).toBeCloseTo(1, 6);
    expect(moonWidths(45 / 3600, instrument('small'))).toBeGreaterThan(1.5);
  });
  it('finds when things are up in the dark', () => {
    const orion = bestTonight(() => deepPos.get('orion')!, 40.4, -3.7, NOW)!;
    // Due south at its highest: 90 - 40.4 - 5.4 degrees up.
    expect(orion.alt).toBeCloseTo(44.2, 0);
    expect(Math.abs(orion.az - 180)).toBeLessThan(5);
    expect(sunAltitude('earth', 40.4, -3.7, orion.ms)).toBeLessThan(-8);
    // Never up from the far south, and nothing is dark at the pole in midsummer.
    expect(bestTonight(() => deepPos.get('m13')!, -80, 0, NOW)).toBeNull();
    expect(bestTonight((t) => position('jupiter', t), -89, 0, NOW)).toBeNull();
  });
});
