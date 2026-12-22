import { describe, expect, it } from 'vitest';
import { FIRST, messages, reach, starsWithin, worlds, yearOf } from '../src/core/radio';
import { AU_PER_LY } from '../src/core/units';
import { len } from '../src/core/vec';

describe('our radio bubble', () => {
  it('has gone about 90 light-years by 2026', () => {
    expect(yearOf(Date.UTC(2026, 11, 22))).toBeCloseTo(2026.97, 1);
    expect(reach(FIRST, 2026.97)).toBeCloseTo(90.1, 0); expect(reach(FIRST, 1900)).toBe(0);
    expect(starsWithin(90)).toBeGreaterThan(5000); expect(starsWithin(90)).toBeLessThan(12000);
    // 540 known stars, brown dwarfs and planets lie within 10 parsecs.
    expect(starsWithin(32.6)).toBeGreaterThan(250); expect(starsWithin(32.6)).toBeLessThan(540);
  });
  it('knows the nearest mild worlds at their measured distances', () => {
    const w = (n: string) => worlds.find((x) => x.name.startsWith(n))!;
    expect(w('Proxima').ly).toBeCloseTo(4.2, 1); expect(w('Luyten').ly).toBeCloseTo(12.4, 1); expect(w('TRAPPIST').ly).toBeCloseTo(40.5, 1); expect(w('Gliese 725').ly).toBeLessThan(12);
    for (const x of worlds) { expect(x.sunlight).toBeGreaterThanOrEqual(0.25); expect(x.sunlight).toBeLessThanOrEqual(1.7); expect(len(x.pos) / AU_PER_LY).toBeCloseTo(x.ly, 3); }
    expect(worlds.map((x) => x.ly)).toEqual([...worlds.map((x) => x.ly)].sort((a, b) => a - b));
  });
  it('delivers letters when light would', () => {
    const m = (n: string) => messages.find((x) => x.target === n)!;
    expect(Math.floor(m('Altair').arrives)).toBe(2000); expect(Math.floor(m('Gliese 581').arrives)).toBe(2029);
    expect(Math.abs(m('47 Ursae Majoris').arrives - 2047.5)).toBeLessThan(1); expect(m('M13').arrives).toBeGreaterThan(20000);
  });
});
