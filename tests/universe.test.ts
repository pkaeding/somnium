import { describe, expect, it } from 'vitest';
import { cloud, KINDS } from '../src/core/kinds';
import { ALL, FROM, heat, HELIUM, joined, neutrons, TO } from '../src/core/minutes';
import { ageAt, NOW, shares, TURN } from '../src/core/recipe';
import { HIGH, LOW, LY, nearest, STEPS } from '../src/core/scales';
const spread = (p: Float32Array, k: number) => { let s = 0; for (let i = k; i < p.length; i += 3) s += p[i]! ** 2; return Math.sqrt(s / (p.length / 3)); };
describe('kinds of galaxy', () => {
  it('are balls, squashed balls or flat discs, as they should be', () => { const f = (id: string) => { const p = cloud(KINDS.find((k) => k.id === id)!, 4000); return spread(p, 1) / spread(p, 0); }; expect(f('round')).toBeGreaterThan(0.85); expect(f('long')).toBeCloseTo(0.5, 1); for (const id of ['lens', 'spiral', 'open', 'barred']) expect(f(id), id).toBeLessThan(0.2); });
  it('keep every dot on the stage', () => { for (const k of KINDS) for (const v of cloud(k, 3000)) expect(Math.abs(v), k.id).toBeLessThan(1.9); });
});
describe('what the universe is made of', () => {
  it('adds up to one at any age', () => { for (const a of [1e-4, 1e-3, 0.1, 1]) expect(Object.values(shares(a)).reduce((x, y) => x + y)).toBeCloseTo(1, 9); expect(shares(1).push).toBeCloseTo(NOW.push, 3); });
  it('is 13.8 billion years old now, and was 370,000 when the first light set out', () => { expect(ageAt(1)).toBeGreaterThan(13.6); expect(ageAt(1)).toBeLessThan(14); expect(ageAt(1 / 1090) * 1e9).toBeGreaterThan(330000); expect(ageAt(1 / 1090) * 1e9).toBeLessThan(420000); });
  it('had almost no push then, and began to speed up some six billion years ago', () => { expect(shares(1 / 1090).push).toBeLessThan(1e-6); expect(shares(1 / 1090).light).toBeGreaterThan(0.2); expect(ageAt(1) - ageAt(TURN)).toBeGreaterThan(5.5); expect(ageAt(1) - ageAt(TURN)).toBeLessThan(6.7); });
});
describe('the first minutes', () => {
  it('cool from ten billion degrees to under a billion', () => { expect(heat(1)).toBeCloseTo(9.9e9, -9); expect(heat(200)).toBeLessThan(1e9); for (let t = FROM; t < TO; t *= 1.2) expect(heat(t * 1.2)).toBeLessThan(heat(t)); });
  it('end with a quarter of the weight as helium', () => { expect(HELIUM).toBeGreaterThan(0.22); expect(HELIUM).toBeLessThan(0.26); expect(joined(100)).toBe(0); expect(joined(600)).toBe(1); });
  it('lose neutrons all the way', () => { for (let t = FROM; t < 300; t *= 1.1) expect(neutrons(t * 1.1)).toBeLessThanOrEqual(neutrons(t)); expect(Math.round(neutrons(275) * ALL)).toBeGreaterThan(50); });
});
describe('how big it all is', () => {
  it('goes up in order, and ends 93 billion light-years wide', () => { for (let i = 1; i < STEPS.length; i++) expect(STEPS[i]!.km).toBeGreaterThan(STEPS[i - 1]!.km * 10); expect((2 * 10 ** HIGH) / LY / 1e9).toBeCloseTo(93, 0); expect(nearest(LOW).name).toBe('The Earth'); expect(nearest(HIGH).name).toBe('All that we can see'); });
});
