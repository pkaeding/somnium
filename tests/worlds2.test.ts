import { describe, expect, it } from 'vitest';
import { blow, SPOT, width, wind } from '../src/core/jupiter';
import { stopped, LY_KM, through, TRIP } from '../src/core/ghosts';
import { BRIGHTEST, edge, most, shine } from '../src/core/quasar';
import { FAMILIES, inside, leaves, NOW, sunLight, zone } from '../src/core/wet';
describe('Jupiter’s winds', () => {
  it('blow both ways, hardest near 23 north', () => { expect(wind(23.5)).toBe(150); expect(wind(-20)).toBeLessThan(0); expect(wind(90)).toBe(0); });
  it('turn the spot once in four and a half days, and let the rest stream by', () => { const p = blow(SPOT.lat + 3, 0, SPOT.days * 24, 2017); expect(p[0]).toBeCloseTo(SPOT.lat + 3); expect(p[1]).toBeCloseTo(0); expect(blow(23.5, 0, 24, 2017)[1]).toBeGreaterThan(9); expect(blow(SPOT.lat, 5, 1, 2017)[0]).toBeGreaterThan(SPOT.lat); });
  it('shrink it as measured', () => { expect(width(2004)).toBeCloseTo(20000); expect(width(2017)).toBeCloseTo(16350); });
});
describe('ghost particles', () => {
  it('pass through nearly anything', () => { expect(stopped(LY_KM)).toBeCloseTo(0.5); expect(stopped(12742)).toBeLessThan(1e-8); expect(TRIP / 60).toBeCloseTo(8.3, 1); expect(through(1e-4, 1)).toBeCloseTo(6.5e10, -5); });
});
describe('quasars', () => {
  it('feed 3C 273 a few Suns a year, within what it can hold', () => { const feed = BRIGHTEST.suns / shine(1); expect(feed).toBeGreaterThan(1); expect(feed).toBeLessThan(10); expect(BRIGHTEST.suns).toBeLessThan(most(BRIGHTEST.weight)); expect(edge(BRIGHTEST.weight)).toBeCloseTo(35.5, 0); });
});
describe('where water stays wet', () => {
  it('has Earth in it, and not Venus', () => { expect(inside(1, 1)).toBe(true); expect(inside(0.723, 1)).toBe(false); expect(zone(4)[0]).toBeCloseTo(1.9); });
  it('moves out past Earth in about a thousand million years', () => { expect(sunLight(0)).toBeCloseTo(0.714, 2); expect(sunLight(NOW)).toBe(1); expect(leaves(1) - NOW).toBeGreaterThan(0.8); expect(leaves(1) - NOW).toBeLessThan(1.5); });
  it('holds three or four of the TRAPPIST-1 planets', () => { const t = FAMILIES[1]!; const k = t.planets.filter((p) => inside(p[1], t.light)).map((p) => p[0]); expect(k).toContain('e'); expect(k).toContain('f'); expect(k).not.toContain('b'); });
});
