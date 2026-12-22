import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { apophisAt, APOPHIS_CLOSEST, craterKm, foundShare, rockAt, rockOrbits, yearsBetween, type Rocks } from '../src/core/asteroids';
import { len } from '../src/core/vec';

const data = JSON.parse(readFileSync('public/data/asteroids.json', 'utf8')) as Rocks;
const orbits = rockOrbits(data);
describe('asteroids', () => {
  it('has the large near-Earth asteroids, Eros first', () => {
    expect(orbits.length).toBeGreaterThan(1000);
    expect(orbits[0]!.a).toBeCloseTo(1.4582, 3);
    // By definition none stays farther from the Sun than 1.3 AU.
    for (const o of orbits) expect(o.a * (1 - o.e)).toBeLessThan(1.301);
  });
  it('keeps each one between its nearest and farthest', () => {
    for (const o of orbits.slice(0, 200)) { const r = len(rockAt(o, Date.UTC(2031, 5, 1))); expect(r).toBeGreaterThan(o.a * (1 - o.e) - 1e-6); expect(r).toBeLessThan(o.a * (1 + o.e) + 1e-6); }
  });
  it('brings Apophis past at the published time and distance', () => {
    // JPL: 0.000254091 AU from Earth's centre at 21:46 UTC on 13 April 2029.
    const d = (m: number) => len(apophisAt(data, APOPHIS_CLOSEST + m * 60000)!);
    expect(d(0)).toBeGreaterThan(38000); expect(d(0)).toBeLessThan(38030);
    expect(d(-60)).toBeGreaterThan(d(0)); expect(d(60)).toBeGreaterThan(d(0));
    expect(apophisAt(data, Date.UTC(2026, 0, 1))).toBeNull();
  });
  it('makes bigger ones rarer, better known and more harmful', () => {
    let last = 0;
    for (let m = 5; m <= 10000; m *= 1.3) { expect(yearsBetween(m)).toBeGreaterThan(last); last = yearsBetween(m); }
    expect(yearsBetween(10000)).toBeCloseTo(1e8, -3);
    expect(craterKm(20)).toBe(0); expect(craterKm(12000)).toBeCloseTo(180, 5);
    expect(foundShare(140)).toBeCloseTo(0.45, 5); expect(foundShare(10000)).toBe(1); expect(foundShare(5)).toBeLessThan(0.01);
  });
});
