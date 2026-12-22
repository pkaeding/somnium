import { describe, expect, it } from 'vitest';
import { LINEUP, LINEUP_FOV, LINEUP_X, lineupAt, lineupShot } from '../src/core/lineup';

const item = (n: string) => LINEUP.find((x) => x.name === n)!;
const MARS_ORBIT_KM = 227.9e6;

describe('the size line-up', () => {
  it('runs from small to large', () => {
    for (let i = 1; i < LINEUP.length; i++) expect(LINEUP[i]!.radiusKm, LINEUP[i]!.name).toBeGreaterThan(LINEUP[i - 1]!.radiusKm);
  });
  it('says true things about them', () => {
    const [earth, sun] = [item('Earth').radiusKm, item('Sun').radiusKm];
    expect(sun / earth).toBeCloseTo(109, 0);
    expect((sun / earth) ** 3).toBeGreaterThan(1.2e6);
    expect(item('Jupiter').radiusKm / earth).toBeCloseTo(11, 0);
    expect(item('Neptune').radiusKm / earth).toBeCloseTo(3.9, 1);
    expect(item('Proxima Centauri').radiusKm / item('Jupiter').radiusKm).toBeCloseTo(1.5, 1);
    expect(item('Pluto').radiusKm * 2).toBeLessThan(4000); // Australia, coast to coast
    expect(item('Pluto').radiusKm / item('A neutron star').radiusKm).toBeCloseTo(99, 0);
    expect(item('Betelgeuse').radiusKm).toBeGreaterThan(MARS_ORBIT_KM);
    expect(item('Betelgeuse').radiusKm).toBeGreaterThan(2.1 * 149.6e6); // inner edge of the asteroid belt
    expect((item('VY Canis Majoris').radiusKm * 2) / 299792 / 3600).toBeCloseTo(1.83, 1); // hours for light to cross
    // Same surface area as Earth's land, 149 million square km.
    expect((4 * Math.PI * item('Mars').radiusKm ** 2) / 149e6).toBeCloseTo(0.97, 1);
  });
  it('leaves gaps, so nothing overlaps', () => {
    for (let i = 1; i < LINEUP.length; i++) expect(LINEUP_X[i]! - LINEUP_X[i - 1]!).toBeGreaterThan(LINEUP[i]!.radiusKm + LINEUP[i - 1]!.radiusKm);
  });
  it.each([0.46, 0.85, 2])('fits each thing and the one before in a window with %s of room', (room) => {
    LINEUP.forEach((it, i) => {
      const s = lineupShot(i, room);
      const half = s.dist * Math.tan((LINEUP_FOV * Math.PI) / 360);
      expect(it.radiusKm).toBeLessThan(half * 0.7);
      expect(LINEUP_X[i]! + it.radiusKm - s.x).toBeLessThan(half * room);
      if (i) expect(s.x - (LINEUP_X[i - 1]! - LINEUP[i - 1]!.radiusKm)).toBeLessThan(half * room);
    });
  });
  it('finds its place again from a link', () => {
    LINEUP.forEach((it, i) => expect(lineupAt(lineupShot(i, 0.85).x, 0.85), it.name).toBeCloseTo(i, 1));
  });
  it('never puts the eye inside something, and zooms without jumping', () => {
    let last = lineupShot(0, 0.85);
    for (let at = 0; at <= LINEUP.length - 1; at += 0.01) {
      const s = lineupShot(at, 0.85);
      LINEUP.forEach((it, i) => expect(Math.hypot(LINEUP_X[i]! - s.x, s.dist)).toBeGreaterThan(it.radiusKm));
      expect(Math.abs(Math.log(s.dist / last.dist))).toBeLessThan(0.08);
      last = s;
    }
  });
});
