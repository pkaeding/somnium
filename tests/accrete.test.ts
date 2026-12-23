import { describe, expect, it } from 'vitest';
import { FROST, grow, kind, LAST, mass, worldsAt } from '../src/core/accrete';
const end = (seed: number, dust = 1) => worldsAt(grow(seed, dust), LAST);
describe('growing planets', () => {
  it('shows a sample', () => { for (const s of [1, 2, 3, 4, 5, 6]) process.stderr.write(`Q ${s} (${grow(s).steps.length}) ${end(s).map((w) => `${w.a.toFixed(1)}:${mass(w).toFixed(1)}${kind(w)[0]}`).join(' ')}\n`); });
  it('keeps all the rock, and gives the same world for the same roll', () => { const h = grow(5), r = (l: { rock: number }[]) => l.reduce((s, w) => s + w.rock, 0); expect(r(worldsAt(h, LAST))).toBeCloseTo(r(h.start), 6); expect(end(5)).toEqual(end(5)); expect(end(5)).not.toEqual(end(6)); });
  it('makes a handful of planets, with small ones inside and giants outside the frost line', () => {
    let giants = 0; for (let s = 1; s <= 40; s++) { const w = end(s), inner = w.filter((x) => x.a < FROST); expect(w.length).toBeGreaterThan(4); expect(w.length).toBeLessThan(22); expect(inner.length).toBeGreaterThan(1); for (const x of w) if (kind(x) === 'gas') { giants++; expect(x.a).toBeGreaterThan(1.8); } }
    expect(giants).toBeGreaterThan(20);
  });
  it('makes giants more often from more dust', () => { const n = (dust: number) => { let k = 0; for (let s = 1; s <= 40; s++) k += end(s, dust).filter((w) => kind(w) === 'gas').length; return k; }; expect(n(0.3)).toBeLessThan(n(1) / 2); expect(n(2)).toBeGreaterThanOrEqual(n(1)); });
  it('goes forward in time', () => { const t = grow(9).steps.map((s) => s.t); expect(t).toEqual([...t].sort((a, b) => a - b)); });
});
