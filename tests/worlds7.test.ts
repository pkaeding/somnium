import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { beside, BY_DAY, GONE, looked, wide } from '../src/core/guest';
import { AGE, EVENTS, inSpan, SPANS, stamp, toGo } from '../src/core/oneyear';
import { across, height, kindOf, measured, pickStars, shares } from '../src/core/sorted';
import { decodeStars } from '../src/core/stars';
const raw = readFileSync('public/data/stars.bin'), cat = decodeStars(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
describe('sorting the stars', () => {
  it('knows the Sun, Betelgeuse and Sirius B apart', () => { expect(kindOf(4.83, 0.65)).toBe('main'); expect(kindOf(-5.5, 1.85)).toBe('giant'); expect(kindOf(11.2, -0.03)).toBe('white'); expect(kindOf(15.5, 1.8)).toBe('main'); expect(kindOf(-6.9, -0.03)).toBe('main'); });
  it('puts hot on the left and bright at the top', () => { expect(across(20000)).toBeLessThan(across(5772)); expect(height(-5)).toBeGreaterThan(height(10)); });
  it('finds that the stars we see are not like the stars next door', () => {
    const near = pickStars(cat, 'near'), seen = pickStars(cat, 'seen'), all = pickStars(cat, 'all'); expect(near.length).toBeGreaterThan(150); expect(seen.length).toBeGreaterThan(6000); expect(all.length).toBeLessThanOrEqual(24000); expect(all.length).toBeGreaterThan(10000);
    expect(shares(cat, near).giant).toBeLessThan(0.05); expect(shares(cat, near).white).toBeGreaterThan(0.01); expect(shares(cat, seen).giant).toBeGreaterThan(0.35);
  });
});
it('leaves out stars whose colour is only a guess, so no one colour stands out', () => {
  const builder = readFileSync('scripts/build-catalog.mjs', 'utf8'), at = builder.indexOf('SPECT_BV =');
  for (const m of builder.slice(at, builder.indexOf('}', at)).matchAll(/:\s*(-?[\d.]+)/g)) expect(measured(+m[1]!), m[1]).toBe(false);
  for (const g of ['near', 'seen', 'all'] as const) { const n = new Map<number, number>(), list = pickStars(cat, g); for (const i of list) { const k = Math.round(cat.bv[i]! * 1000); n.set(k, (n.get(k) ?? 0) + 1); } expect(Math.max(...n.values()) / list.length, g).toBeLessThan(0.03); }
});
describe('the guest star', () => {
  it('was brighter than Venus, seen by day for 23 days and gone after 653', () => { expect(looked(0)).toBe(-6); expect(looked(BY_DAY)).toBeCloseTo(-4.2); expect(looked(GONE)).toBeCloseTo(6); });
  it('had the thin Moon right beside it at dawn in New Mexico on 5 July, a day and a half on', () => { expect(beside('moon', 1.67)).toBeLessThan(5); expect(beside('moon', 1.67)).toBeLessThan(beside('moon', 0)); expect(beside('sun', 0)).toBeGreaterThan(15); expect(beside('sun', 0)).toBeLessThan(40); });
  it('left a cloud about ten light-years wide by now', () => { expect(wide(1054)).toBe(0); expect(wide(2026)).toBeGreaterThan(9); expect(wide(2026)).toBeLessThan(11.5); });
});
describe('all of time in one year', () => {
  it('puts the Sun in September, the dinosaurs’ end on 30 December and people in the last minutes', () => { expect(stamp(AGE)).toBe('1 January'); expect(stamp(4.57e9)).toMatch(/^\d+ (August|September)$/); expect(stamp(6.6e7)).toMatch(/^30 December/); expect(stamp(3e5)).toMatch(/^31 December, 23:4/); expect(toGo(438)).toBeCloseTo(1, 1); expect(stamp(57)).toContain('0.13 seconds'); });
  it('lists events in order, with several in each span', () => { for (let i = 1; i < EVENTS.length; i++) expect(EVENTS[i]![1]).toBeLessThan(EVENTS[i - 1]![1]); for (const s of SPANS) expect(inSpan(s).length, s.id).toBeGreaterThanOrEqual(6); });
});
