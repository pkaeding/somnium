import { describe, expect, it } from 'vitest';
import { apart, miss, placeOf, SEEN, TRUE, URANUS, NEPTUNE } from '../src/core/hidden';
import { position } from '../src/core/ephemeris';
describe('finding Neptune by its pull', () => {
  it('has both planets about where they were', () => { for (const [id, p] of [['uranus', URANUS], ['neptune', NEPTUNE]] as const) for (const y of [1800, 1846]) { const v = position(id, Date.UTC(y, 0, 1)), l = ((Math.atan2(-v[2], v[0]) * 180) / Math.PI + 360) % 360; process.stderr.write(`Q ${id} ${y} real ${l.toFixed(1)} ours ${placeOf(p, y).toFixed(1)}\n`); expect(apart(l, placeOf(p, y))).toBeLessThan(6); } });
  it('makes Uranus stray by tens of seconds of arc', () => { const top = Math.max(...SEEN.map(Math.abs)); process.stderr.write(`Q strays ${SEEN.filter((_, i) => i % 8 === 0).map((x) => x.toFixed(1)).join(' ')}\n`); expect(top).toBeGreaterThan(3); expect(top).toBeLessThan(150); });
  it('is explained best by a planet in the right place', () => { expect(miss(TRUE.a, TRUE.at).off).toBeLessThan(0.01); let best = { a: 0, at: 0, off: 1e9 }; for (let a = 25; a <= 40; a += 1) for (let at = 0; at < 360; at += 5) { const { off } = miss(a, at); if (off < best.off) best = { a, at, off }; } expect(apart(best.at, TRUE.at)).toBeLessThan(12); expect(miss(36, TRUE.at).off).toBeLessThan(miss(30, TRUE.at + 60).off); });
});
