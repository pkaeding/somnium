import { describe, expect, it } from 'vitest';
import { advance, fit, lap, measured, SEEN, seenShare, speed, strayed, swarm, visible } from '../src/core/darkmatter';
import { rng } from '../src/core/galaxy';
describe('what holds a galaxy together', () => {
  it('matches the measured speeds with dark matter, and not without', () => { process.stderr.write(`Q ${[2, 5, 8.2, 12, 16, 20, 25].map((r) => `${r}: ${speed(r).toFixed(0)}/${visible(r).toFixed(0)}/${measured(r)?.toFixed(0)}`).join(' ')} fit ${fit(1).toFixed(1)} ${fit(0).toFixed(0)}\n`); expect(fit(1)).toBeLessThan(6); expect(fit(0)).toBeGreaterThan(40); expect(fit(0.8)).toBeGreaterThan(fit(1)); expect(fit(1.25)).toBeGreaterThan(fit(1)); });
  it('leaves the visible part in charge near the middle only', () => { expect(seenShare(3)).toBeGreaterThan(0.6); expect(seenShare(25)).toBeLessThan(0.4); expect(SEEN).toBeLessThan(9e10); expect(lap(8.2)).toBeGreaterThan(210); expect(lap(8.2)).toBeLessThan(235); });
  it('keeps its stars with dark matter and loses the outer ones without', () => { const a = swarm(800, rng(3)), b = swarm(800, rng(3)); for (let i = 0; i < 300; i++) { advance(a, 2, 1); advance(b, 2, 0); } expect(strayed(a)).toBeLessThan(0.01); expect(strayed(b)).toBeGreaterThan(0.04); });
});
