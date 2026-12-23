import { describe, expect, it } from 'vitest';
import { drift, EARTH, HEAVY, JUPITER, LIMIT, near, PARK, points, push, type Rock } from '../src/core/lagrange';
const gone = (m: number, i: number, years: number, from = 1e-3) => { const p = points(m)[i]!, r = drift(m, { at: [p[0] + from, p[1] + from], v: [0, 0] }, years * 2 * Math.PI); return Math.hypot(r.at[0] - p[0], r.at[1] - p[1]); };
describe('five places to park', () => {
  it('finds places where nothing pushes', () => { for (const m of [EARTH, JUPITER, HEAVY]) for (const p of points(m)) { const a = push(m, p, [0, 0]); expect(Math.hypot(...a)).toBeLessThan(1e-6); } });
  it('puts Webb 1.5 million km out', () => { expect(PARK / 1e6).toBeCloseTo(1.5, 1); });
  it('keeps rocks at the last two, and loses them from the first three', () => { for (const i of [3, 4]) expect(gone(HEAVY, i, 20), `L${i + 1}`).toBeLessThan(0.1); for (const i of [0, 1, 2]) expect(gone(HEAVY, i, i === 2 ? 12 : 3), `L${i + 1}`).toBeGreaterThan(0.1); });
  it('keeps the rocks the page lets go at 4 and 5 for sixty years', () => { for (const i of [4, 5]) { const p = points(HEAVY)[i - 1]!; let r: Rock = { at: near(HEAVY, i), v: [0, 0] }, wide = 0; for (let t = 0; t < 60; t += 0.1) { r = drift(HEAVY, r, 0.2 * Math.PI); wide = Math.max(wide, Math.hypot(r.at[0] - p[0], r.at[1] - p[1])); } process.stderr.write(`Q wide ${i} ${wide.toFixed(3)}\n`); expect(wide, `place ${i}`).toBeGreaterThan(0.05); expect(wide, `place ${i}`).toBeLessThan(0.5); } });
  it('has a limit to how heavy the planet may be', () => { expect(LIMIT).toBeCloseTo(0.0385, 4); expect((1 - LIMIT) / LIMIT).toBeCloseTo(24.96, 2); expect(gone(0.06, 3, 12)).toBeGreaterThan(0.1); });
});
