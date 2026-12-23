import { describe, expect, it } from 'vitest';
import { dotsSeen, lit, look, moonsAt, NIGHTS, venus } from '../src/core/galileo';
import { dot, norm } from '../src/core/vec';
describe('Galileo’s nights', () => {
  it('finds the moons where he drew them', () => {
    for (const n of NIGHTS) {
      const got = dotsSeen(n.ms);
      // On the 8th he missed Callisto, far out to the east. On the 12th two were too close in for his glass.
      const extra = n.day === '8 January' || n.day === '12 January' ? 1 : 0;
      if (n.east !== null) expect(got.east, n.day).toBe(n.east + extra);
      if (n.west !== null) expect(got.west, n.day).toBe(n.west);
    }
    expect(moonsAt(NIGHTS[1]!.ms).find((m) => m.id === 'callisto')!.east).toBeGreaterThan(9);
  });
  it('gives Venus every phase if it goes round the Sun, and only slivers if it stays this side of it', () => {
    const t = Array.from({ length: 300 }, (_, i) => Date.UTC(1610, 4, 1) + i * 2 * 864e5); expect(Math.max(...t.map((x) => lit(x, 'sun')))).toBeGreaterThan(0.97); expect(Math.max(...t.map((x) => lit(x, 'earth')))).toBeLessThan(0.5);
    for (const x of t.slice(0, 5)) expect(dot(norm(venus(x, 'sun').venus), norm(venus(x, 'earth').venus))).toBeCloseTo(1); expect(look(Date.UTC(1611, 0, 1)).wide).toBeGreaterThan(20);
    expect(lit(Date.UTC(1610, 9, 1), 'sun')).toBeGreaterThan(0.75); expect(lit(Date.UTC(1611, 1, 1), 'sun')).toBeLessThan(0.3);
  });
});
