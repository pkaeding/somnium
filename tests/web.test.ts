import { describe, expect, it } from 'vitest';
import { beam, corner, gap, place, side, SIDE } from '../src/core/bend';
import { age, COUNT, crowd, emptyShare, fourier, growth, N, ripples, SHOTS, START, web } from '../src/core/web';
describe('the cosmic web', () => {
  const t0 = performance.now(), w = web(), took = performance.now() - t0, rms = (d: Float64Array) => Math.sqrt(d.reduce((s, v) => s + (v - 1) ** 2, 0) / COUNT);
  it('there and back again through the transform changes nothing', () => { const a = ripples(3), b = a.slice(), im = new Float64Array(COUNT); fourier(b, im, -1); fourier(b, im, 1); for (let i = 0; i < COUNT; i += 97) expect(b[i]).toBeCloseTo(a[i]!, 9); });
  it('loses no matter', () => { for (const d of w.crowds) expect(d.reduce((s, v) => s + v, 0)).toBeCloseTo(COUNT, 3); expect(crowd(w.shots[0]!).length).toBe(COUNT); });
  it('starts nearly even and grows in step while ripples are small', () => { expect(rms(w.crowds[0]!)).toBeLessThan(0.1); const s = 3, a = START + (s * (1 - START)) / (SHOTS - 1); expect(rms(w.crowds[s]!) / rms(w.crowds[0]!) / (a / START)).toBeGreaterThan(0.75); expect(rms(w.crowds[s]!) / rms(w.crowds[0]!) / (a / START)).toBeLessThan(1.25); });
  it('ends with knots, and a good deal of nearly empty space', () => { expect(emptyShare(w.crowds[0]!)).toBe(0); expect(emptyShare(w.crowds.at(-1)!)).toBeGreaterThan(0.25); expect(w.crowds.at(-1)![w.knot]).toBeGreaterThan(20); });
  it('stays in the box', () => { for (const v of w.shots.at(-1)!) { expect(v >= 0 && v <= N).toBe(true); } });
  it('is quick enough to work out when the scene opens', () => { expect(took).toBeLessThan(5000); });
  it('dates it: 13.8 billion years today, and half grown at about 5 to 6', () => { expect(growth(1)).toBe(1); expect(age(1)).toBeCloseTo(13.8, 1); expect(age(0.5)).toBeGreaterThan(4); expect(age(0.5)).toBeLessThan(6.5); });
});
describe('the shape of space', () => {
  it('adds up to 180 degrees only when flat', () => { expect(corner(0) * 3).toBeCloseTo(180, 6); expect(corner(0.8) * 3).toBeGreaterThan(200); expect(corner(-0.8) * 3).toBeLessThan(160); });
  it('matches the area rule on a ball: the extra angle is the area times the curvature', () => { const k = 1, r = Math.acos(1 / Math.sqrt(3)); expect(corner(k, r) * 3).toBeCloseTo(270, 6); });
  it('joins the corners', () => { for (const k of [-1, -0.3, 0, 0.3, 1]) { const s = side(k, 0); expect(s.at(-1)![0]).toBeCloseTo(SIDE, 5); } });
  it('brings beams together on a ball, and parts them on a saddle', () => { expect(gap(0, 2, 0.6)).toBe(0.6); expect(gap(1, 1.5, 0.6)).toBeLessThan(0.1); expect(gap(-1, 1.5, 0.6)).toBeGreaterThan(1); });
  it('keeps flat beams straight, and every point drawable', () => { for (const p of beam(0, 0.3, 2.3)) expect(place(0, p)[2]).toBeCloseTo(0.3 * Math.sign(place(0, beam(0, 0.3, 2.3)[0]!)[2]), 6); for (const k of [-1, -0.01, 0.01, 1]) for (const p of beam(k, 0.3, 2.3)) for (const v of place(k, p)) expect(Number.isFinite(v)).toBe(true); });
});
