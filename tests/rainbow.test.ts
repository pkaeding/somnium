import { describe, expect, it } from 'vitest';
import { bend, bow, crowd, out, path, ring, top } from '../src/core/rainbow';
describe('rainbows and ice rings', () => {
  it('puts red outside at 42 degrees and blue inside', () => { process.stderr.write(`Q ${[650, 550, 420].map((l) => `${bow(l).toFixed(1)}/${bow(l, 2).toFixed(1)}/${ring(l).toFixed(1)}/${bow(l, 1, 'methane').toFixed(1)}`).join(' ')}\n`); expect(bow(650)).toBeGreaterThan(41.8); expect(bow(650)).toBeLessThan(42.7); expect(bow(420)).toBeGreaterThan(40); expect(bow(420)).toBeLessThan(41); });
  it('turns the colours round in the second bow, some 10 degrees outside', () => { expect(bow(650, 2)).toBeGreaterThan(50); expect(bow(420, 2)).toBeGreaterThan(bow(650, 2)); expect(bow(420, 2)).toBeLessThan(54.5); });
  it('makes a ring of 22 degrees from ice, and a wider bow on Titan', () => { expect(ring(650)).toBeCloseTo(21.6, 0); expect(ring(420)).toBeGreaterThan(ring(650)); expect(bow(600, 1, 'methane')).toBeGreaterThan(47.5); expect(bow(600, 1, 'methane')).toBeLessThan(51); });
  it('sends no light back farther out than the bow', () => { const n = bend(600), best = bow(600); for (let b = 0; b < 1; b += 0.01) expect(out(b, n)).toBeLessThanOrEqual(best + 1e-9); expect(out(crowd(n), n)).toBeCloseTo(best); expect(top(50)).toBeLessThan(0); });
  it('draws a path that agrees with the sum', () => { for (const [b, k] of [[0.3, 1], [0.86, 1], [0.95, 2]] as const) { const p = path(b, bend(600), k), a = p.at(-2)!, z = p.at(-1)!; for (const q of p.slice(1, -1)) expect(Math.hypot(...q)).toBeCloseTo(1); const back = Math.acos(-(z[0] - a[0]) / Math.hypot(z[0] - a[0], z[1] - a[1])) * 180 / Math.PI; expect(back).toBeCloseTo(out(b, bend(600), k), 4); } });
});
