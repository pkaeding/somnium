import { describe, expect, it } from 'vitest';
import { AGE, ageAt, CLEAR, farNow, farThen, growth, placeOf, seeds, sizeAt } from '../src/core/seeds';

const variance = (at: [number, number, number][], cells: number) => { const c = new Float64Array(cells ** 3); for (const p of at) { const [x, y, z] = p.map((v) => Math.min(cells - 1, Math.floor(v * cells))) as [number, number, number]; c[(x * cells + y) * cells + z]!++; } const m = at.length / c.length; return c.reduce((s, v) => s + (v / m - 1) ** 2, 0) / c.length; };

describe('the oldest light', () => {
  it('gives the accepted ages and distances', () => {
    expect(AGE).toBeCloseTo(13.79, 1); expect(ageAt(CLEAR) * 1e6).toBeGreaterThan(355); expect(ageAt(CLEAR) * 1e6).toBeLessThan(385);
    expect(farNow(CLEAR)).toBeGreaterThan(44.8); expect(farNow(CLEAR)).toBeLessThan(46); expect(farThen(CLEAR) * 1000).toBeCloseTo(41.6, 0);
    // The farthest galaxy known, MoM-z14: 280 million years after the start, about 33.8 billion light-years off now.
    const a = 1 / 15.44; expect(ageAt(a) * 1000).toBeGreaterThan(275); expect(ageAt(a) * 1000).toBeLessThan(295); expect(farNow(a)).toBeCloseTo(33.8, 0);
    for (const t of [0.0004, 0.1, 5, 13]) expect(ageAt(sizeAt(t)) / t).toBeCloseTo(1, 4);
  });
  it('grows unevenness as size at first, then more slowly', () => {
    expect(growth(1)).toBeCloseTo(1, 9); expect(growth(0.02) / growth(0.01)).toBeGreaterThan(1.95); expect(growth(0.02) / growth(0.01)).toBeLessThan(2.1); expect(growth(1) / growth(0.5)).toBeLessThan(1.75);
    // Slowed by dark energy to about 0.78 of what it would have been.
    expect(growth(0.05) / 0.05).toBeGreaterThan(1.22); expect(growth(0.05) / 0.05).toBeLessThan(1.33);
  });
  it('makes a patch whose points drift toward crowds, the same every time', () => {
    const s = seeds(24), t = seeds(24); expect(s.drift).toEqual(t.drift);
    const n = 24, h = 1 / n, id = (x: number, y: number, z: number) => (((x + n) % n) * n + ((y + n) % n)) * n + ((z + n) % n);
    // Drawing together is what crowding means: crowd = minus the divergence of the drift.
    let [ab, aa, bb] = [0, 0, 0];
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) {
      const div = (s.drift[id(x + 1, y, z) * 3]! - s.drift[id(x - 1, y, z) * 3]! + s.drift[id(x, y + 1, z) * 3 + 1]! - s.drift[id(x, y - 1, z) * 3 + 1]! + s.drift[id(x, y, z + 1) * 3 + 2]! - s.drift[id(x, y, z - 1) * 3 + 2]!) / (2 * h), c = -s.crowd[id(x, y, z)]!;
      ab += div * c; aa += div * div; bb += c * c;
    }
    expect(ab / Math.sqrt(aa * bb)).toBeGreaterThan(0.95); expect(Math.sqrt(bb / n ** 3)).toBeCloseTo(1.45, 0);
  });
  it('starts almost perfectly even and ends clumped', () => {
    const s = seeds(32), all = (g: number) => Array.from({ length: s.n ** 3 }, (_, i) => placeOf(s, i, g));
    expect(variance(all(1), 16)).toBeGreaterThan(1); expect(variance(all(1), 8)).toBeGreaterThan(20 * variance(all(growth(0.05)), 8));
  });
});
