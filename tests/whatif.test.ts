import { describe, expect, it } from 'vitest';
import { brightness, faintest, month, RING_LIMIT, ringHeight, RINGS, second, SWAPS, tide, width } from '../src/core/whatif';
import { len } from '../src/core/vec';

const s = (id: string) => SWAPS.find((x) => x.id === id)!;
describe('if the sky were different', () => {
  it('changes nothing when nothing is changed', () => {
    expect(width(s('moon'))).toBeCloseTo(0.52, 2); expect(brightness(s('moon'))).toBe(1); expect(tide(s('moon'))).toBe(1); expect(month(s('moon'))).toBeCloseTo(27.3, 0);
  });
  it('sizes the others', () => {
    expect(width(s('near')) / width(s('moon'))).toBeCloseTo(4, 2); expect(tide(s('near'))).toBeCloseTo(64, 6); expect(width(s('jupiter'))).toBeCloseTo(21, 0);
    expect(width(s('neptune'))).toBeGreaterThan(7); expect(width(s('neptune'))).toBeLessThan(8); expect(brightness(s('jupiter'))).toBeGreaterThan(5000);
    // Io, a little farther out, takes 1.77 days round Jupiter.
    expect(month(s('jupiter'))).toBeCloseTo(1.77 * (384400 / 421700) ** 1.5, 1);
    // Rings from tip to tip.
    expect(2 * Math.atan(140220 / 384400) * 57.3).toBeCloseTo(40, 0);
  });
  it('puts rings where geometry says', () => {
    expect(ringHeight(0, RINGS[1])).toBeCloseTo(90, 6); expect(ringHeight(40, RINGS[1])).toBeGreaterThan(25); expect(ringHeight(40, RINGS[1])!).toBeGreaterThan(ringHeight(40, 1.6)!);
    expect(RING_LIMIT).toBeCloseTo(65.5, 0); expect(ringHeight(RING_LIMIT + 0.5, RINGS[1])).toBeNull(); expect(ringHeight(RING_LIMIT - 0.5, RINGS[1])).toBeGreaterThan(0);
  });
  it('dims the stars and sends the second moon round', () => {
    expect(faintest(0)).toBe(6.5); expect(faintest(1)).toBeCloseTo(3.7, 1); expect(faintest(6000)).toBeLessThan(0);
    const a = second([1, 0, 0], [0, 1, 0], 0), b = second([1, 0, 0], [0, 1, 0], 27.32 * 0.55 ** 1.5);
    expect(len(a)).toBeCloseTo(0.55, 9); expect(a[1]).toBeCloseTo(0, 9); a.forEach((v, i) => expect(b[i]).toBeCloseTo(v, 9));
  });
});
