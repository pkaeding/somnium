import { describe, expect, it } from 'vitest';
import { airmass, cellSize, delay, flicker, glint, N, patch, picture, sharpest } from '../src/core/seeing';
describe('starlight through moving air', () => {
  it('looks through more air near the horizon', () => { expect(airmass(90)).toBeCloseTo(1, 1); expect(airmass(30)).toBeCloseTo(2, 1); expect(airmass(5)).toBeGreaterThan(9); expect(flicker(10, false)).toBeGreaterThan(flicker(80, false) * 4); expect(flicker(10, true)).toBeLessThan(flicker(10, false) / 5); });
  it('neither adds nor loses light on average', () => { let s = 0; for (let i = 0; i < 4000; i++) s += glint(i * 0.037, 30, false, 1); expect(s / 4000).toBeGreaterThan(0.85); expect(s / 4000).toBeLessThan(1.15); });
  it('has patches of about 10 cm for one second of arc', () => { expect(patch(1)).toBeCloseTo(0.11, 1); expect(sharpest(8.2)).toBeCloseTo(0.017, 2); });
  it('wrinkles as the rule says', () => { let s = 0, n = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { s += (delay(i * 0.37, j * 0.41, 0) - delay(i * 0.37 + 1, j * 0.41, 0)) ** 2; n++; } expect(s / n).toBeGreaterThan(3); expect(s / n).toBeLessThan(12); });
  it('makes a small telescope sharp, a big one blurred, and a mended one sharp again', () => {
    const mean = (m: number, fix: boolean) => { let s = 0; for (let i = 0; i < 6; i++) s += picture(m, 1, i * 3.3, fix).strehl; return s / 6; };
    process.stderr.write(`Q strehl small ${mean(0.08, false).toFixed(2)} big ${mean(2.4, false).toFixed(3)} mended ${mean(2.4, true).toFixed(2)}\n`);
    expect(picture(2, 1, 0, false, false).strehl).toBeCloseTo(1, 3); expect(mean(0.08, false)).toBeGreaterThan(0.6); expect(mean(2.4, false)).toBeLessThan(0.12); expect(mean(2.4, true)).toBeGreaterThan(0.25);
    const l = picture(2, 1, 0, false, false).light; expect(l.indexOf(Math.max(...l))).toBe((N / 2) * N + N / 2); expect(cellSize(2.4, 1) * N).toBeGreaterThan(1.5);
  });
});
