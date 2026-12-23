import { describe, expect, it } from 'vitest';
import { raDecToWorld } from '../src/core/frames';
import { len, sub } from '../src/core/vec';
import { from, speedAt, turnedBy, VISITORS, whereabouts } from '../src/core/visitors';
const [O, B, A] = VISITORS as [typeof VISITORS[0] & object, typeof VISITORS[0] & object, typeof VISITORS[0] & object];
const off = (a: readonly number[], b: readonly number[]) => (Math.acos(a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) * 180) / Math.PI;
describe('visitors from other stars', () => {
  it('has them closest to the Sun on the right day', () => { for (const v of VISITORS) { expect(len(whereabouts(v, 0))).toBeCloseTo(v.q); expect(len(whereabouts(v, 20))).toBeGreaterThan(v.q); expect(len(whereabouts(v, -20))).toBeCloseTo(len(whereabouts(v, 20))); } });
  it('gives the published speeds between the stars and at closest', () => { expect(speedAt(O)).toBeCloseTo(26.33, 0); expect(speedAt(B)).toBeCloseTo(32.3, 0); expect(speedAt(A)).toBeCloseTo(58, 0); expect(speedAt(O, O.q)).toBeCloseTo(87.7, 0); expect(speedAt(B, B.q)).toBeCloseTo(43.9, 0); expect(speedAt(A, A.q)).toBeCloseTo(68.3, 0); });
  it('moves at that speed along the path', () => { for (const v of VISITORS) { const p = whereabouts(v, 100), r = len(p), d = len(sub(whereabouts(v, 100.01), whereabouts(v, 99.99))) / 0.02 * 1731.45684; expect(d).toBeCloseTo(speedAt(v, r), 1); } });
  it('brings the first from near Vega and the second from Cassiopeia', () => { expect(off(from(O), raDecToWorld(279.2, 38.8))).toBeLessThan(10); expect(off(from(B), raDecToWorld(33, 59.5))).toBeLessThan(5); expect(off(from(A), raDecToWorld(295, -19))).toBeLessThan(5); });
  it('turns the slowest path most', () => { expect(turnedBy(O)).toBeGreaterThan(100); expect(turnedBy(A)).toBeLessThan(25); });
});
