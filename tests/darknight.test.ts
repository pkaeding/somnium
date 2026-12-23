import { describe, expect, it } from 'vitest';
import { covered, inShell, REACH, scatterStars, shellShare, shortBy, STAR, SUNS } from '../src/core/darknight';

describe('why the night is dark', () => {
  it('gets the same light from every shell, though far ones hold more and smaller stars', () => {
    for (const k of [2, 5, 20, 45]) expect(shellShare(k), `${k}`).toBeCloseTo(1 / REACH, 6);
    expect(inShell(20) / inShell(10)).toBeGreaterThan(4);
  });
  it('fills the sky as you see farther', () => { expect(covered(0)).toBe(0); expect(covered(8)).toBeCloseTo(0.52, 1); expect(covered(45)).toBeGreaterThan(0.98); });
  it('scatters stars that really cover that much', () => {
    const f = scatterStars(), far = [...f.far.slice(0, 5)]; expect([...far].sort((a, b) => b - a)).toEqual(far);
    // Look in many directions and count how often a star is in the way.
    for (const steps of [10, 25]) {
      let hit = 0; const N = 500;
      for (let n = 0; n < N; n++) {
        const y = 1 - (2 * (n + 0.5)) / N, r = Math.sqrt(1 - y * y), a = n * 2.399963, d = [r * Math.cos(a), y, r * Math.sin(a)];
        for (let i = f.count - 1; i >= 0 && f.far[i]! < steps; i--) { const c = d[0]! * f.dir[i * 3]! + d[1]! * f.dir[i * 3 + 1]! + d[2]! * f.dir[i * 3 + 2]!; if (c > 0 && 1 - c * c < (STAR / f.far[i]!) ** 2) { hit++; break; } }
      }
      expect(Math.abs(hit / N - covered(steps)), `${steps}`).toBeLessThan(0.1);
    }
  });
  it('says how far short our universe falls', () => {
    // Harrison put the distance at about 10^23 to 10^24 light-years.
    expect(Math.log10(shortBy())).toBeGreaterThan(13); expect(Math.log10(shortBy())).toBeLessThan(15); expect(SUNS / 1000).toBeCloseTo(185, -1);
  });
});
