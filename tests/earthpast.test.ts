import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bombs, chill, energyJ, fallout, sayTime, secondsAt, shroud } from '../src/core/chicxulub';
import { at, iceShare, juneSun, sample, sunAt, type Climate } from '../src/core/iceage';

const c = JSON.parse(readFileSync('public/data/climate.json', 'utf8')) as Climate;
const YEAR = 365.25 * 86400;

describe('ice ages', () => {
  it('has today’s orbit at the start of the table', () => {
    expect(c.orbit.e[0]).toBeCloseTo(0.0167, 4);
    expect(c.orbit.tilt[0]! * 180 / Math.PI).toBeCloseTo(23.44, 1);
    expect(c.orbit.peri[0]! * 180 / Math.PI).toBeCloseTo(102.9, 0);
  });
  it('gives the published June sunlight at 65 north', () => {
    // Berger and Loutre: about 480 now, over 520 around 11,000 years ago, about 550 at 126,000.
    expect(sunAt(c, 0)).toBeGreaterThan(470); expect(sunAt(c, 0)).toBeLessThan(485);
    const early = Math.max(...[9, 10, 11, 12].map((k) => sunAt(c, k)));
    expect(early).toBeGreaterThan(515); expect(early).toBeLessThan(535);
    expect(Math.max(...[124, 126, 128].map((k) => sunAt(c, k)))).toBeGreaterThan(535);
  });
  it('is brighter with more tilt, and when June comes nearest the Sun', () => {
    expect(juneSun(0.017, 0.427, 1.8)).toBeGreaterThan(juneSun(0.017, 0.386, 1.8));
    expect(juneSun(0.04, 0.409, -Math.PI / 2)).toBeGreaterThan(juneSun(0.04, 0.409, Math.PI / 2));
  });
  it('has most ice near 20,000 years ago and little now', () => {
    expect(iceShare(at(c.ocean, 0))).toBe(0);
    expect(iceShare(at(c.ocean, 18))).toBe(1);
    expect(iceShare(at(c.ocean, 123))).toBeLessThan(0.1);
    expect(at(c.antarctica, 21)).toBeLessThan(-8);
  });
  it('shows the Younger Dryas in the Greenland record', () => {
    const g = (y: number) => sample(c.greenland, y);
    expect(g(14500)).toBeGreaterThan(g(12500) + 8);
    expect(g(10000)).toBeGreaterThan(g(12500) + 10);
    for (let i = 1; i < c.greenland.length; i++) expect(c.greenland[i]![0]).toBeGreaterThanOrEqual(c.greenland[i - 1]![0]);
  });
});
describe('Chicxulub', () => {
  it('has an energy in the published range', () => {
    expect(energyJ()).toBeGreaterThan(1e23); expect(energyJ()).toBeLessThan(1e24);
    expect(bombs()).toBeGreaterThan(1e9);
  });
  it('runs forward in time without jumps', () => {
    let last = -Infinity;
    for (let s = 0; s <= 1.0001; s += 0.01) { const t = secondsAt(Math.min(1, s)); expect(t).toBeGreaterThan(last); last = t; }
    expect(secondsAt(0.12)).toBeCloseTo(0, 6);
    expect(last).toBeCloseTo(30 * YEAR, -3);
  });
  it('covers the world in hours, darkens it for two years, then clears', () => {
    expect(fallout(4 * 3600)).toBe(180);
    expect(shroud(YEAR)).toBeGreaterThan(0.9);
    expect(shroud(20 * YEAR)).toBeLessThan(0.05);
    const low = Math.min(...Array.from({ length: 300 }, (_, i) => chill(i / 10 * YEAR)));
    expect(low).toBeGreaterThan(-15); expect(low).toBeLessThan(-12);
  });
  it('says times in words', () => {
    expect(sayTime(-3)).toBe('3 seconds before');
    expect(sayTime(3600 * 5)).toBe('5 hours after');
    expect(sayTime(YEAR * 3)).toBe('3 years after');
    expect(sayTime(1)).toBe('1 second after');
  });
});
