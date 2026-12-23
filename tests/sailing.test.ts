import { describe, expect, it } from 'vitest';
import { arcturusIn, canoe, crossing, GUIDES, house, risesAt, RISERS, toward, VOYAGE_DAYS, where } from '../src/core/sailing';

const NIGHT = Date.UTC(2026, 4, 16, 8);
describe('sailing by the stars', () => {
  it('puts the pole star as high as you are north, within a degree', () => {
    for (const lat of [5, 20, 45]) for (let h = 0; h < 24; h += 5) expect(Math.abs(where(GUIDES.polaris, lat, -150, NIGHT + h * 36e5).alt - lat)).toBeLessThan(1);
  });
  it('agrees with the navigators: the Cross stands on a gap equal to itself at the latitude of Hawaiʻi', () => {
    const at = (lat: number) => { const t = crossing(toward(GUIDES.gacrux), -150, NIGHT); return [where(GUIDES.gacrux, lat, -150, t).alt, where(GUIDES.acrux, lat, -150, t).alt] as const; };
    const [top, low] = at(21); expect(top).toBeCloseTo(12, 0); expect(Math.abs(top - low - low)).toBeLessThan(0.6);
    const [t0, l0] = at(0); expect(t0).toBeCloseTo(33, 0); expect(l0).toBeCloseTo(27, 0);
  });
  it('brings Arcturus overhead at 19 north, and farther north in the past', () => {
    const t = crossing(toward(GUIDES.arcturus), -155, NIGHT); expect(where(GUIDES.arcturus, 19.05, -155, t).alt).toBeGreaterThan(89.8);
    expect(arcturusIn(2026)).toBeCloseTo(19.05, 1); expect(arcturusIn(1200)).toBeGreaterThan(23); expect(arcturusIn(1200)).toBeLessThan(24.2);
  });
  it('sails north, then west, in about three weeks', () => {
    expect(VOYAGE_DAYS).toBeGreaterThan(20); expect(VOYAGE_DAYS).toBeLessThan(24);
    expect(canoe(0)).toMatchObject({ lat: -17.5, west: false }); expect(canoe(99).lon).toBeCloseTo(-156, 3); expect(canoe(99).lat).toBe(20.5);
  });
  it('lays out the star compass as the Voyaging Society does', () => {
    expect([0, 90, 180, 270].map((a) => house(a).name)).toEqual(['ʻĀkau', 'Hikina', 'Hema', 'Komohana']);
    expect(house(45)).toMatchObject({ name: 'Manu', quarter: 'Koʻolau' }); expect(house(78.75).name).toBe('Lā'); expect(house(101.25)).toMatchObject({ name: 'Lā', quarter: 'Malanai' });
    expect(house(11.25).name).toBe('Haka'); expect(house(191.25)).toMatchObject({ name: 'Haka', quarter: 'Kona' }); expect(house(348.75)).toMatchObject({ name: 'Haka', quarter: 'Hoʻolua' }); expect(house(359).i).toBe(0);
  });
  it('has stars rise where they should', () => {
    expect(risesAt(0, 20)).toBeCloseTo(90, 5); expect(risesAt(89, 20)).toBeNull();
    // Watch each one come up in the model of the sky.
    for (const g of RISERS) {
      let low = { alt: 99, az: 0 };
      for (let m = 0; m < 1436; m += 2) { const p = where(g, 20.5, -150, NIGHT + m * 6e4); if (p.az < 180 && Math.abs(p.alt) < Math.abs(low.alt)) low = p; }
      expect(Math.abs(low.az - risesAt(g.dec, 20.5)!), g.name).toBeLessThan(0.7);
    }
  });
});
