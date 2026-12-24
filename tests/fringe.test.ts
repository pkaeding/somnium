import { describe, expect, it } from 'vitest';
import { feast, held, SHOTS, SPAN } from '../src/core/feast';
import { voyagerAt, years, ZONES, zone } from '../src/core/fringe';
describe('where the solar system ends', () => {
  it('has Voyager 1 a light-day out in November 2026, and centuries from the Oort cloud', () => { expect(voyagerAt(Date.UTC(2026, 10, 18))).toBeCloseTo(173.1); expect(voyagerAt(Date.UTC(2012, 7, 25))).toBeGreaterThan(118); expect(voyagerAt(Date.UTC(2012, 7, 25))).toBeLessThan(126); expect(years(2000, Date.UTC(2026, 11, 24))).toBeGreaterThan(450); });
  it('names each zone in turn', () => { for (let i = 1; i < ZONES.length; i++) expect(ZONES[i]!.from).toBeGreaterThan(ZONES[i - 1]!.from); expect(zone(20).name).toContain('planets'); expect(zone(40).name).toContain('Kuiper'); expect(zone(121).note).toContain('heliopause'); expect(zone(30000).name).toContain('Oort'); });
});
describe('our galaxy eating a small one', () => {
  const f = feast(500);
  it('starts whole and ends as a long stream', () => { expect(held(f, 0)).toBeGreaterThan(0.95); expect(held(f, 20)).toBeGreaterThan(0.35); expect(held(f, SHOTS - 1)).toBeLessThan(0.25); });
  it('keeps the stars bound to us, on a loop between about 15 and 75 kpc', () => { let lo = 999, hi = 0; for (let s = 0; s < SHOTS; s++) { const d = Math.hypot(...f.middle.slice(s * 3, s * 3 + 3)); lo = Math.min(lo, d); hi = Math.max(hi, d); } expect(lo).toBeGreaterThan(8); expect(lo).toBeLessThan(30); expect(hi).toBeLessThan(80); for (const v of f.shots.at(-1)!) expect(Math.abs(v)).toBeLessThan(140); expect(SPAN).toBe(5); });
  it('is quick enough to work out when the scene opens', () => { const t = performance.now(); feast(); expect(performance.now() - t).toBeLessThan(2500); });
});
