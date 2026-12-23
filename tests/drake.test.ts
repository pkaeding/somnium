import { describe, expect, it } from 'vitest';
import { canTalk, company, GUESSES, nearest, others, spell, STARS, starsNear } from '../src/core/drake';

describe('how many others', () => {
  it('multiplies the guesses', () => { expect(others({ mild: 0.5, life: 1, radio: 1, years: 1000 })).toBe(1000); expect(others(GUESSES.middling)).toBeCloseTo(6); expect(others(GUESSES.hopeful)).toBeCloseTo(1e5); });
  it('counts stars near us as the surveys do: about 60 within 16 light-years', () => { expect(starsNear(16.3)).toBeGreaterThan(50); expect(starsNear(16.3)).toBeLessThan(90); expect(starsNear(1e5)).toBe(STARS); expect(starsNear(999.99)).toBeCloseTo(starsNear(1000), -4); });
  it('puts them closer together the more there are', () => {
    const d = [1, 10, 1e3, 1e5, 1e7].map((n) => nearest(n)!); expect(d).toEqual([...d].sort((a, b) => b - a));
    expect(d[2]).toBeGreaterThan(500); expect(d[2]).toBeLessThan(3000); expect(nearest(0.1)).toBeNull();
    // Even if every star had someone, the nearest would be a few light-years off.
    expect(nearest(STARS)).toBeGreaterThan(2); expect(nearest(STARS)).toBeLessThan(5);
  });
  it('knows that a short life leaves no time to talk', () => { expect(canTalk(5000, 1000)).toBe(false); expect(canTalk(100, 1000)).toBe(true); expect(company(0.01)).toBeCloseTo(0.01, 3); });
  it('gives each place its spell, one lifetime long', () => { const a = spell(3, 0), b = spell(3, 1); expect(b.turn).toBe(a.turn + 1); expect(b.age).toBeCloseTo(a.age); });
});
