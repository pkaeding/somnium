import { describe, expect, it } from 'vitest';
import { AGES, eraAt, heavens, turnSince } from '../src/core/dinosky';
describe('the sky over the dinosaurs', () => {
  it('names the times', () => { expect(eraAt(66.5).name).toContain('Cretaceous'); expect(eraAt(150).name).toContain('Jurassic'); expect(eraAt(0).name).toBe('today'); expect(eraAt(240).name).toContain('before'); });
  it('puts the Sun more than a quarter of the way back round at the end of the dinosaurs', () => { expect(turnSince(66) / 2 / Math.PI).toBeCloseTo(0.29, 2); });
  it('invents a night with a fair number of bright stars, and keeps it for a while', () => { const a = heavens(66), n = a.list.filter((s) => s.mag < 1.5).length; expect(n).toBeGreaterThan(8); expect(n).toBeLessThan(40); expect(heavens(68).list).toEqual(a.list); expect(heavens(71).list).not.toEqual(a.list); expect(AGES.map((x) => x.age)).toEqual(AGES.map((x) => x.age).sort((p, q) => p - q)); });
});
