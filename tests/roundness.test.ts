import { describe, expect, it } from 'vitest';
import { escape, fastest, gravity, LIMIT, looks, lumps, radius, SPINNERS, squash, STUFF, tallest, WORLDS } from '../src/core/roundness';

const w = (id: string) => WORLDS.find((x) => x.id === id)!;
describe('why worlds are round', () => {
  it('gets gravity right for the Earth and the Moon', () => { expect(gravity(6371, 5514)).toBeCloseTo(9.82, 1); expect(gravity(1737, 3344)).toBeCloseTo(1.62, 1); expect(escape(6371, 5514) / 1000).toBeCloseTo(11.2, 1); });
  it('sorts the real worlds as they are', () => {
    const kind = (id: string) => looks(lumps(radius(w(id)), STUFF[w(id).stuff]));
    expect(['eros', 'phobos', 'hyperion', 'vesta'].map(kind)).toEqual(['lumpy', 'lumpy', 'lumpy', 'lumpy']);
    expect(['mimas', 'ceres', 'moon', 'earth'].map(kind)).toEqual(['nearly round', 'round', 'round', 'round']);
  });
  it('lets smaller worlds hold up taller mountains, and Earth about nine kilometres', () => { expect(tallest(6371, 2700 * 2.04)).toBeCloseTo(9 / 2.04, 0); expect(tallest(3390, 3930)).toBeGreaterThan(tallest(6371, 5514) * 2); });
  it('squashes a liquid ball as Maclaurin found', () => {
    expect(LIMIT.w).toBeCloseTo(0.449, 2); expect(LIMIT.e).toBeCloseTo(0.93, 2);
    expect(1 / squash(23.93, 5514)!).toBeCloseTo(231, -1); // Newton's own answer for the Earth was 1 in 230
    for (const s of SPINNERS) { const q = squash(s.hours, s.density)!; expect(q, s.name).toBeGreaterThan(s.real); expect(q, s.name).toBeLessThan(s.real * 2.3); } // real worlds are denser inside, so they bulge less
    expect(squash(fastest(5514) * 0.98, 5514)).toBeNull(); expect(fastest(5514)).toBeGreaterThan(1.8); expect(fastest(5514)).toBeLessThan(2.6);
  });
});
