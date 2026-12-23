import { describe, expect, it } from 'vitest';
import { BABYLON, builtUp, dayThen, daysInYear, drawnNoon, EVIDENCE, hoursOff, LEAPS, leapsBy, moonKm, noonToNoon, OLDEST, sunUp, TURNERS } from '../src/core/daylength';

const planet = (id: string) => TURNERS.find((p) => p.id === id)!;
describe('how long is a day', () => {
  it('tells a turn from a day, on every planet', () => {
    expect(noonToNoon(planet('earth')) * 24).toBeCloseTo(24, 4);
    expect(noonToNoon(planet('mercury'))).toBeCloseTo(175.9, 0); expect(noonToNoon(planet('venus'))).toBeCloseTo(116.75, 1);
    expect(noonToNoon(planet('mars')) * 24 * 60).toBeCloseTo(24 * 60 + 39.6, 0); expect(noonToNoon(planet('jupiter')) * 24).toBeCloseTo(9.925, 2);
  });
  it('starts and ends the drawing at noon, with one night between', () => {
    for (const p of TURNERS) {
      const T = drawnNoon(p); expect(sunUp(p, 0), p.id).toBeCloseTo(1, 9); expect(sunUp(p, T), p.id).toBeCloseTo(1, 6); expect(sunUp(p, T / 2), p.id).toBeCloseTo(-1, 6);
      if (p.id === 'mercury' || p.id === 'venus') expect(T).toBe(noonToNoon(p)); else expect(T).toBeGreaterThan(Math.abs(p.turn) * 1.04);
    }
  });
  it('passes through the evidence and only ever grows', () => {
    for (const e of EVIDENCE) expect(dayThen(e.ago), e.what).toBeCloseTo(e.hours, 6);
    for (let a = 0; a < OLDEST; a += 20) expect(dayThen(a + 20), `${a}`).toBeLessThan(dayThen(a));
    expect(dayThen(66)).toBeCloseTo(23.6, 1); expect(daysInYear(dayThen(70))).toBeCloseTo(372, 0);
  });
  it('puts the Moon where the published studies do', () => {
    // Meyers and Malinverno 2018: 341,000 km. Lantink and others 2022: 321,800 km.
    expect(moonKm(24)).toBeCloseTo(384400, 0); expect(Math.abs(moonKm(18.68) - 341000)).toBeLessThan(3000); expect(Math.abs(moonKm(16.9) - 321800)).toBeLessThan(3000);
  });
  it('counts 27 leap seconds and explains Babylon', () => {
    expect(LEAPS).toHaveLength(27); expect(leapsBy(1971)).toBe(0); expect(leapsBy(2000)).toBe(22); expect(leapsBy(2026)).toBe(27);
    expect(hoursOff(BABYLON.west)).toBeCloseTo(3.25, 1); expect(Math.abs(builtUp(19.6) / 3600 - hoursOff(BABYLON.west))).toBeLessThan(0.3);
  });
});
