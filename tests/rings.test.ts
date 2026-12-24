import { describe, expect, it } from 'vitest';
import { crumbs, lap, limit, MIMAS, open, PARTS, strewn } from '../src/core/rings';
describe('Saturn’s rings', () => {
  it('has them edge-on when astronomers say', () => { expect(Math.abs(open(Date.UTC(2025, 2, 23)))).toBeLessThan(0.15); expect(Math.abs(open(Date.UTC(2038, 9, 15)))).toBeLessThan(0.15); expect(Math.abs(open(Date.UTC(2017, 9, 1)))).toBeGreaterThan(26); });
  it('puts the gap where a crumb laps Mimas twice', () => expect(lap(MIMAS) / lap(PARTS[2][1])).toBeCloseTo(2, 1));
  it('has the main rings inside the line for loose ice', () => { expect(limit(900)).toBeGreaterThan(125000); expect(limit(500)).toBeGreaterThan(PARTS[3][2]); expect(limit(900)).toBeLessThan(MIMAS); });
  it('strews loose crumbs all the way round, and keeps a whole moon whole', () => { const c = crumbs(500, 3), p = new Float32Array(1500), spread = () => { let s = 0; const q = new Set<number>(); for (let i = 0; i < 500; i++) q.add(Math.floor((Math.atan2(p[3 * i + 2]!, p[3 * i]!) + Math.PI) / (Math.PI / 4))); s = q.size; return s; }; strewn(c, 110000, 6000, 900, true, p, 1); expect(spread()).toBeGreaterThanOrEqual(8); strewn(c, 180000, 6000, 900, false, p, 1); expect(spread()).toBeLessThanOrEqual(2); });
});
