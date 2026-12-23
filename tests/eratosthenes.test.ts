import { describe, expect, it } from 'vitest';
import { AROUND, away, CITIES, flat, lean, NEAR_SUN, real, round, shadow } from '../src/core/eratosthenes';
describe('measuring the Earth with a stick', () => {
  const [, alex] = CITIES, far = CITIES.at(-1)!;
  it('gets the size of the Earth from any two cities', () => { for (const c of CITIES.slice(1)) expect(round(away(c), real(c))).toBeCloseTo(AROUND, 3); expect(real(alex!)).toBeCloseTo(7.1, 5); });
  it('fits a flat Earth to two sticks, but not to a third', () => { expect(flat(alex!)).toBeCloseTo(real(alex!), 6); expect(NEAR_SUN).toBeGreaterThan(6000); expect(NEAR_SUN).toBeLessThan(6500); expect(real(far) - flat(far)).toBeGreaterThan(5); });
  it('turns shadows into angles and back', () => { expect(lean(shadow(33))).toBeCloseTo(33); expect(shadow(45)).toBeCloseTo(100); });
});
