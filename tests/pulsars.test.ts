import { describe, expect, it } from 'vitest';
import { BEAM, clicks, crabIn, engraved, flash, HYDROGEN, MAP, PULSARS, RATE, rim, TILT } from '../src/core/pulsars';

const by = (id: string) => PULSARS.find((p) => p.id === id)!;
/** Loudness of one pitch in some samples. */
const tone = (s: Float32Array, hz: number) => { let a = 0, b = 0; for (let i = 0; i < s.length; i++) { a += s[i]! * Math.cos((2 * Math.PI * hz * i) / RATE); b += s[i]! * Math.sin((2 * Math.PI * hz * i) / RATE); } return Math.hypot(a, b) / s.length; };
describe('spinning stars', () => {
  it('flash only for those the beam sweeps over', () => {
    const peak = (seen: number) => Math.max(...Array.from({ length: 720 }, (_, i) => flash(i / 720, seen)));
    expect(peak(TILT)).toBeCloseTo(1, 3); expect(peak(TILT + 5 * BEAM)).toBeLessThan(0.001); expect(peak(Math.PI - TILT)).toBeCloseTo(1, 3);
    // Once a turn from one side; from the equator with an upright beam, twice.
    expect(flash(0, TILT)).toBeCloseTo(1, 6); expect(flash(0.5, TILT)).toBeLessThan(0.001);
  });
  it('sound: one click a turn, and the fastest hums its own note', () => {
    const slow = clicks(by('first')); let n = 0, quiet = 9999;
    for (const v of slow) { if (Math.abs(v) > 0.2 && quiet > 4000) n++; quiet = Math.abs(v) > 0.2 ? 0 : quiet + 1; }
    expect(n).toBe(3);
    const fast = clicks(by('fast'), 1); expect(tone(fast, 716.36)).toBeGreaterThan(tone(fast, 500) * 20);
    for (const p of PULSARS) { let top = 0; for (const v of clicks(p, 2)) top = Math.max(top, Math.abs(v)); expect(top).toBeLessThanOrEqual(0.401); }
  });
  it('the fastest one’s surface moves at a good part of the speed of light', () => { expect(rim(by('fast'))).toBeGreaterThan(0.15); expect(rim(by('fast'))).toBeLessThan(0.25); });
  it('writes the map in hydrogen ticks, to be read back', () => {
    expect(MAP).toHaveLength(14);
    for (const b of MAP) expect(parseInt(engraved(b).replaceAll('|', '1').replaceAll('–', '0'), 2) / HYDROGEN).toBeCloseTo(b.period, 8);
    // The catalogue has the Crab at 33.392 ms, measured about 1992.
    expect(crabIn(1992) * 1000).toBeCloseTo(33.4, 1); expect(crabIn(2026)).toBeCloseTo(by('crab').period, 4);
  });
});
