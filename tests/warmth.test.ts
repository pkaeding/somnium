import { describe, expect, it } from 'vitest';
import { bare, layers, under, WORLDS } from '../src/core/warmth';
describe('how warm a world is', () => {
  it('agrees with the published bare temperatures', () => { expect(bare(1, 0.3)).toBeCloseTo(-18, 0); expect(bare(0.723, 0.76) + 273.15).toBeGreaterThan(225); expect(bare(0.723, 0.76) + 273.15).toBeLessThan(235); expect(bare(1.524, 0.25) + 273.15).toBeCloseTo(210, -1); });
  it('finds Venus colder than Earth without its air, and far hotter with it', () => { const v = WORLDS.venus, e = WORLDS.earth; expect(bare(v.au, v.back)).toBeLessThan(bare(e.au, e.back)); expect(v.real).toBeGreaterThan(400); expect(layers(bare(v.au, v.back), v.real)).toBeGreaterThan(80); });
  it('undoes itself', () => expect(under(-18, layers(-18, 15))).toBeCloseTo(15));
});
