import { describe, expect, it } from 'vitest';
import { discOverlap, moonEclipticLatitude, moonOrbitTilt, moonPhase, nextLunarEclipse, nextSolarEclipse, previousEclipse, shadowCone, sunCovered } from '../src/core/eclipse';
import { position } from '../src/core/ephemeris';
import { bodyFrame } from '../src/core/observer';
import { kmToAu, KM_PER_AU } from '../src/core/units';
import { addScaled, cross, dot, len, sub } from '../src/core/vec';

const MOON_R = kmToAu(1737.4);
const minutes = (a: number, b: number) => Math.abs(a - b) / 60000;

describe('eclipse dates against NASA\'s published catalogue', () => {
  it.each([
    [Date.UTC(2024, 0, 1), 'total', Date.UTC(2024, 3, 8, 18, 17)],
    [Date.UTC(2024, 5, 1), 'annular', Date.UTC(2024, 9, 2, 18, 45)],
    [Date.UTC(2026, 6, 1), 'total', Date.UTC(2026, 7, 12, 17, 46)],
  ])('solar after %d is %s', (from, kind, peak) => {
    const e = nextSolarEclipse(from);
    expect(e.kind).toBe(kind);
    expect(minutes(e.peak, peak)).toBeLessThan(2);
  });
  it.each([
    [Date.UTC(2025, 1, 1), 'total', Date.UTC(2025, 2, 14, 6, 59)],
    [Date.UTC(2026, 7, 1), 'partial', Date.UTC(2026, 7, 28, 4, 13)],
  ])('lunar after %d is %s', (from, kind, peak) => {
    const e = nextLunarEclipse(from);
    expect(e.kind).toBe(kind);
    expect(minutes(e.peak, peak)).toBeLessThan(2);
  });
  it('steps backwards to the eclipse before', () => {
    const e = nextSolarEclipse(Date.UTC(2024, 5, 1));
    expect(minutes(previousEclipse('solar', e.peak).peak, Date.UTC(2024, 3, 8, 18, 17))).toBeLessThan(2);
  });
});

describe('our own geometry agrees with the real eclipses', () => {
  const peak = Date.UTC(2024, 3, 8, 18, 17, 20);
  it('hides the whole Sun from Mazatlan-to-Texas at greatest eclipse and only part of it elsewhere', () => {
    const e = nextSolarEclipse(Date.UTC(2024, 0, 1));
    const at = (lat: number, lon: number, t = e.peak) => sunCovered(bodyFrame('earth', t, lat, lon).origin, position('moon', t), MOON_R);
    expect(at(e.lat!, e.lon!)).toBe(1);
    const ny = at(40.7, -74, Date.UTC(2024, 3, 8, 19, 25)); // New York's maximum: about 90%
    expect(ny).toBeGreaterThan(0.87);
    expect(ny).toBeLessThan(0.93);
    expect(at(-34, 151)).toBe(0); // Sydney, night
  });
  it('makes an umbra 100 to 270 km wide on the ground', () => {
    const m = position('moon', peak);
    const cone = shadowCone(m, MOON_R);
    const d = len(sub(position('earth', peak), m)) - kmToAu(6371);
    const width = 2 * cone.umbraAt(d) * KM_PER_AU;
    expect(width).toBeGreaterThan(100);
    expect(width).toBeLessThan(270);
    expect(cone.penumbraAt(d) * KM_PER_AU).toBeGreaterThan(3000);
  });
  it('gives a negative umbra (ring of fire) for the October 2024 annular eclipse', () => {
    const t = Date.UTC(2024, 9, 2, 18, 45);
    const m = position('moon', t);
    expect(shadowCone(m, MOON_R).umbraAt(len(sub(position('earth', t), m)) - kmToAu(6371))).toBeLessThan(0);
  });
  it('covers the whole Moon with Earth\'s umbra in March 2025', () => {
    const t = Date.UTC(2025, 2, 14, 6, 59);
    const moon = position('moon', t);
    const e = position('earth', t);
    const cone = shadowCone(e, kmToAu(6371));
    const rel = sub(moon, e);
    const along = dot(rel, cone.axis);
    const off = len(cross(rel, cone.axis));
    expect(off + MOON_R).toBeLessThan(cone.umbraAt(along));
  });
});

describe('why eclipses are rare', () => {
  it('tilts the Moon\'s orbit by about five degrees', () => {
    for (const y of [2020, 2024, 2030]) {
      const t = moonOrbitTilt(Date.UTC(y, 4, 5));
      expect(t).toBeGreaterThan(4.9);
      expect(t).toBeLessThan(5.4);
    }
  });
  it('has the Moon near the ecliptic at an eclipse, but usually not at new moon', () => {
    expect(Math.abs(moonEclipticLatitude(Date.UTC(2024, 3, 8, 18)))).toBeLessThan(0.6);
    expect(Math.abs(moonEclipticLatitude(Date.UTC(2024, 6, 5, 23)))).toBeGreaterThan(3); // new moon, no eclipse
  });
  it('knows the phase', () => {
    const p = moonPhase(Date.UTC(2024, 3, 8, 18, 21));
    expect(Math.min(p, 360 - p)).toBeLessThan(0.1);
    expect(moonPhase(Date.UTC(2025, 2, 14, 6, 55))).toBeCloseTo(180, 0);
  });
});

describe('disc overlap', () => {
  it('handles apart, covered, ring and half cases', () => {
    expect(discOverlap(1, 1, 2)).toBe(0);
    expect(discOverlap(1, 1.1, 0)).toBe(1);
    expect(discOverlap(1, 0.5, 0)).toBeCloseTo(0.25);
    expect(discOverlap(1, 1000, 1000)).toBeCloseTo(0.5, 2);
  });
  it('ignores an occluder behind the Sun', () => {
    expect(sunCovered([1, 0, 0], addScaled([0, 0, 0], [-1, 0, 0], 2), 0.1)).toBe(0);
  });
});
