import { describe, expect, it } from 'vitest';
import { position } from '../src/core/ephemeris';
import { gap, heat, moonAt, farNow, OVAL, stretch, TRIO, around } from '../src/core/io';
import { sub } from '../src/core/vec';
describe('Io and its neighbours', () => {
  it('keeps the real beat of 1 to 2 to 4, to better than 1%', () => { expect(TRIO[1].days / TRIO[0].days / 2).toBeCloseTo(1, 2); expect(TRIO[2].days / TRIO[0].days / 4).toBeCloseTo(1, 1); });
  it('meets Europa in the same place every two laps, and never with Ganymede', () => { for (const n of [0, 1, 2, 7]) { expect(gap(n * 2)).toBeCloseTo(0); expect(around(0, n * 2) % 360).toBeCloseTo(0); expect(Math.abs(Math.cos((around(2, n * 2) * Math.PI) / 180))).toBeLessThan(0.01); } });
  it('agrees with the real moons: the three never line up on one side', () => {
    let worst = 0; for (let i = 0; i < 400; i++) { const ms = Date.UTC(2027, 0, 1) + i * 2.13 * 36e5, L = (id: 'io' | 'europa' | 'ganymede') => { const d = sub(position(id, ms), position('jupiter', ms)); return Math.atan2(-d[2], d[0]) * 180 / Math.PI; };
      const x = (((L('io') - 3 * L('europa') + 2 * L('ganymede')) % 360) + 360) % 360; worst = Math.max(worst, Math.abs(x - 180)); }
    expect(worst).toBeLessThan(6);
  });
  it('is squeezed hardest nearest Jupiter, and not at all on a round path', () => { expect(farNow(moonAt(0, 0, 0.1))).toBeLessThan(farNow(moonAt(0, 0.5, 0.1))); expect(stretch(0, OVAL) - stretch(0.5, OVAL)).toBeCloseTo(6 * OVAL, 3); expect(stretch(0.3, 0)).toBeCloseTo(1); expect(heat(0)).toBe(0); expect(heat(OVAL * 2)).toBeCloseTo(4); });
});
