import { describe, expect, it } from 'vitest';
import { cast, CHAPTERS, chapterAt, holeLog, HOLES, holesLeft, lifeLog, logAt, placeOf, SGR_A, shining } from '../src/core/ending';

describe('how it all ends', () => {
  it('runs forward in even chapters, and back', () => {
    for (const c of CHAPTERS) expect(logAt(placeOf(c.log))).toBeCloseTo(c.log, 9);
    for (let i = 1; i <= 50; i++) expect(logAt(i / 50)).toBeGreaterThan(logAt((i - 1) / 50));
    expect(chapterAt(0).name).toBe('Much like today'); expect(chapterAt(placeOf(100)).name).toContain('last black hole');
  });
  it('gives stars and black holes about the right spans', () => {
    expect(lifeLog(1)).toBe(10); expect(lifeLog(0.1)).toBeCloseTo(13, 6);
    expect(holeLog(1)).toBeCloseTo(67.3, 1); expect(holeLog(SGR_A)).toBeCloseTo(87.2, 1); expect(holeLog(1e11)).toBeCloseTo(100.3, 1);
  });
  it('puts out the blue stars first, then every star, then every black hole', () => {
    const c = cast(4000), blue = (log: number) => { let k = 0; for (let i = 0; i < c.count; i++) if (c.look[i * 3 + 2]! > 0.8 && c.look[i * 3]! <= log && c.look[i * 3 + 1]! > log) k++; return k; };
    expect(shining(c, 8)).toBeGreaterThan(1300); expect(blue(8)).toBeGreaterThan(15); expect(blue(11.6)).toBe(0); expect(shining(c, 12.5)).toBeGreaterThan(200); expect(shining(c, 13.4)).toBe(0);
    expect(holesLeft(60)).toBe(HOLES.length); expect(holesLeft(80)).toBeLessThan(20); expect(holesLeft(99)).toBeGreaterThan(0); expect(holesLeft(101)).toBe(0);
  });
});
