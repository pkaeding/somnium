import { describe, expect, it } from 'vitest';
import { back, EDGE, images, ring } from '../src/core/lens';
describe('light bent by weight', () => {
  it('bends by 1.75 at the edge of the Sun', () => expect(EDGE).toBeCloseTo(1.75, 2));
  it('makes rings of a few seconds of arc from a galaxy, wider with weight', () => { expect(ring(1e12)).toBeCloseTo(2.3, 1); expect(ring(4e12) / ring(1e12)).toBeCloseTo(2); });
  it('sends a whole circle back to one point', () => { for (let a = 0; a < 6; a++) { const b = back([Math.cos(a), Math.sin(a)], 1); expect(Math.hypot(...b)).toBeCloseTo(0); } });
  it('shows two images off to one side, one when far off, and four with a squashed lens', () => { expect(images([0.4, 0], 1)).toHaveLength(2); expect(images([1.5, 0], 1)).toHaveLength(1); expect(images([0.05, 0.03], 1, 0.15)).toHaveLength(4); });
});
