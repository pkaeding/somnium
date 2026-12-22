import { describe, expect, it } from 'vitest';
import { BLASTS, blastsBy, bubbleRadius, BUBBLE, familyAt, fullMoons, harm, inside, ironAt, nearestFamily, sunAt } from '../src/core/stardust';
import { dist, len } from '../src/core/vec';
import { FAMILIES, IRON, STEPS } from '../src/data/bubble';

describe('the bubble of exploded stars', () => {
  it('grows to its published size, 165 parsecs, give or take 6', () => {
    expect(Math.abs(bubbleRadius(0) - 165)).toBeLessThan(3);
    expect(bubbleRadius(14.4)).toBe(0);
    for (let t = 14; t > 0; t--) expect(bubbleRadius(t - 1)).toBeGreaterThan(bubbleRadius(t));
  });
  it('starts the Sun 300 parsecs away and lets it in about 5 million years ago, as published', () => {
    expect(Math.abs(dist(sunAt(BUBBLE.born), BUBBLE.centre) - 300)).toBeLessThan(45);
    expect(inside(6.5)).toBe(false); expect(inside(3.5)).toBe(true); expect(inside(0)).toBe(true);
  });
  it('finds the younger families on its edge when they were born', () => {
    FAMILIES.forEach(({ path }, i) => {
      if (i < 2) return;
      const born = STEPS[STEPS.length - path.length]!;
      // The paper gives the edge a thickness of 23 parsecs.
      expect(Math.abs(dist(familyAt(i, born)!, BUBBLE.centre) - bubbleRadius(born)), `${i}`).toBeLessThan(60);
      expect(familyAt(i, born + 0.01)).toBeNull();
    });
  });
  it('joins the table smoothly', () => {
    expect(familyAt(0, 16)).toEqual([40, 19, -24]); expect(familyAt(0, 0)).toEqual([109, -61, 29]);
    expect(familyAt(0, 4)![0]).toBeCloseTo(90.5, 5); expect(len(familyAt(1, 15)!)).toBeGreaterThan(0);
  });
  it('sets off about as many stars as the paper needs, close to the two old families', () => {
    expect(BLASTS.length).toBeGreaterThanOrEqual(8); expect(BLASTS.length).toBeLessThanOrEqual(26);
    expect(blastsBy(15)).toBe(0); expect(blastsBy(0)).toBe(BLASTS.length);
    BLASTS.forEach((b, i) => expect(dist(b.pos, familyAt(i % 2, b.ago)!)).toBeLessThan(25));
    for (const t of [2.4, 6.2]) { expect(nearestFamily(t)).toBeGreaterThan(50); expect(nearestFamily(t)).toBeLessThan(150); }
  });
});
describe('iron from the stars', () => {
  it('has two peaks, at about 2.4 and 6.2 million years', () => {
    const top = (a: number, b: number) => IRON.filter(([t]) => t > a && t < b).reduce((p, q) => (q[1] > p[1] ? q : p))[0];
    expect(top(0, 4.5)).toBeCloseTo(2.44); expect(top(4.5, 10)).toBeCloseTo(6.24);
    expect(ironAt(12, false)).toBeNull();
    expect(ironAt(6.2, true)! / ironAt(6.2, false)!).toBeCloseTo(2 ** (6.24 / 2.6), 5);
  });
  it('puts danger and brightness in the right order', () => {
    expect([5, 15, 60, 200].map(harm)).toEqual(['severe', 'maybe', 'mild', 'none']);
    expect(fullMoons(10)).toBeCloseTo(52.5, 0); expect(fullMoons(100)).toBeCloseTo(0.525, 2);
  });
});
