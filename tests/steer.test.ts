import { describe, expect, it } from 'vitest';
import { norm, type Vec3 } from '../src/core/vec';
import { rng } from '../src/core/galaxy';
import { echo, recognise, shift } from '../src/core/steer';
describe('finding your way in space', () => {
  it('times an echo', () => { expect(echo(384400)).toBeCloseTo(2.56, 2); expect(echo(149597870.7) / 60).toBeCloseTo(16.6, 1); });
  it('hears a craft going away as a lower note', () => { expect(shift(17, 8400)).toBeCloseTo(-476000, -4); });
  it('knows three stars out of sixty by their gaps alone', () => { const d = rng(5), k = Array.from({ length: 60 }, (): Vec3 => norm([d() - 0.5, d() - 0.5, d() - 0.5])); expect(recognise([k[7]!, k[31]!, k[52]!], k)).toEqual([7, 31, 52]); });
});
