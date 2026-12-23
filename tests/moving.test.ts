import { describe, expect, it } from 'vitest';
import { AHEAD, ONWARD, PER_YEAR, SLANT, spinSpeed, WARMER } from '../src/core/moving';
import { worldToRaDec } from '../src/core/frames';
import { len } from '../src/core/vec';
describe('how fast you are moving', () => {
  it('spins at 465 m/s at the equator and not at all at the poles', () => { expect(spinSpeed(0)).toBeCloseTo(0.465, 3); expect(spinSpeed(90)).toBeCloseTo(0, 6); });
  it('goes the right ways', () => { expect(len(ONWARD)).toBeCloseTo(1); expect(worldToRaDec(AHEAD).ra).toBeCloseTo(167.94, 1); const o = worldToRaDec(ONWARD); process.stderr.write(`Q slant ${SLANT.toFixed(1)} toward ${o.ra.toFixed(0)} ${o.dec.toFixed(0)} per year ${PER_YEAR.toFixed(1)}\n`); expect(o.dec).toBeGreaterThan(45); expect(o.dec).toBeLessThan(50); expect(SLANT).toBeGreaterThan(55); expect(SLANT).toBeLessThan(65); });
  it('warms the sky ahead by 3.36 thousandths of a degree', () => { expect(WARMER).toBeCloseTo(3.36, 2); expect(PER_YEAR).toBeGreaterThan(45); });
});
