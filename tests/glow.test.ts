import { describe, expect, it } from 'vitest';
import { classOf, CLASSES, glow, patch, peak, seenShare } from '../src/core/glow';
describe('the colour of heat', () => {
  it('peaks where it should', () => { for (const k of [3000, 5772, 12000]) { expect(glow(peak(k), k)).toBeCloseTo(1); expect(glow(peak(k) * 1.1, k)).toBeLessThan(1); expect(glow(peak(k) * 0.9, k)).toBeLessThan(1); } expect(peak(5772)).toBeCloseTo(502, 0); });
  it('knows how much of it we can see', () => { expect(seenShare(5772)).toBeGreaterThan(0.33); expect(seenShare(5772)).toBeLessThan(0.45); expect(seenShare(3000)).toBeLessThan(0.1); });
  it('sorts stars into classes', () => { expect(classOf(5772)[0]).toBe('G'); expect(classOf(3500)[0]).toBe('M'); expect(classOf(12100)[0]).toBe('B'); expect(CLASSES.reduce((s, c) => s + c[2], 0)).toBeCloseTo(99.3, 0); expect(patch(11544)).toBeCloseTo(16); });
});
