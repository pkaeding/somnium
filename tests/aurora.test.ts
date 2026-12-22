import { describe, expect, it } from 'vitest';
import { midnightAngle, activityNeeded, auroraAxes, auroraEdge, magneticLatitude, MAG_POLE, poleBearing, stormName } from '../src/core/aurora';
import { spin } from '../src/core/ephemeris';
import { cross, dot, len, norm, sub } from '../src/core/vec';

describe('aurora', () => {
  it('measures latitude from the magnetic pole', () => {
    expect(magneticLatitude(MAG_POLE.lat, MAG_POLE.lon)).toBeCloseTo(90, 4);
    expect(magneticLatitude(-MAG_POLE.lat, MAG_POLE.lon + 180)).toBeCloseTo(-90, 4);
    // New York is magnetically farther north than Madrid, though they share a latitude.
    expect(magneticLatitude(40.7, -74)).toBeGreaterThan(magneticLatitude(40.4, -3.7) + 5);
    expect(magneticLatitude(69.65, 18.96)).toBeGreaterThan(64);
  });
  it('allows for the lopsided field: London is farther from the lights than a bar magnet says', () => {
    // Field lines followed through IGRF-14.
    for (const [lat, lon, want, within] of [[69.65, 18.96, 67.2, 1], [51.5, -0.1, 47.4, 2], [40.7, -74, 48.8, 1.5], [64.1, -21.9, 64.1, 1.5], [55.95, -3.2, 53, 1.5], [-42.9, 147.3, -53.6, 3.5]] as const) {
      expect(Math.abs(magneticLatitude(lat, lon) - want), `${lat},${lon}`).toBeLessThan(within);
    }
  });
  it('turns the ring with the Sun, once a day', () => {
    const at = (h: number) => midnightAngle(spin('earth', Date.UTC(2026, 11, 22, h)), [1, 0, 0], false);
    const d = (((at(6) - at(0)) * 180) / Math.PI + 720) % 360;
    expect(Math.min(d, 360 - d)).toBeGreaterThan(70);
    expect(Math.min(d, 360 - d)).toBeLessThan(115);
  });
  it('follows NOAA: 66 degrees when quiet, 48 in the greatest storms', () => expect([auroraEdge(0), auroraEdge(9)]).toEqual([66, 48]));
  it('says what each place needs', () => {
    expect(activityNeeded(magneticLatitude(69.65, 18.96)).overhead).toBeLessThan(1);
    expect(activityNeeded(magneticLatitude(19.1, 72.9)).low).toBeGreaterThan(9);
    const ny = activityNeeded(magneticLatitude(40.7, -74));
    expect(ny.low).toBeGreaterThan(2);
    expect(ny.low).toBeLessThan(ny.overhead);
    expect(activityNeeded(-60)).toEqual(activityNeeded(60));
  });
  it('sets the ring square, with midnight away from the Sun', () => {
    const s = spin('earth', Date.UTC(2026, 11, 22));
    const sun = norm([0.3, 0.1, -0.9]);
    for (const south of [false, true]) {
      const [x, y, z] = auroraAxes(s, sun, south);
      expect(dot(x, sun)).toBeLessThan(0);
      expect(len(sub(cross(x, y), z))).toBeLessThan(1e-9);
      expect(Math.sign(dot(z, s.pole))).toBe(south ? -1 : 1);
    }
  });
  it('points the right way', () => {
    expect(poleBearing(0, MAG_POLE.lon)).toBeCloseTo(0, 5);
    expect(poleBearing(-33.9, 151.2)).toBeGreaterThan(150);
    expect(poleBearing(-33.9, 151.2)).toBeLessThan(210);
  });
  it('names storms', () => expect([0, 4, 5, 9].map(stormName)).toEqual(['quiet', 'lively', 'minor storm', 'extreme storm']));
});
