import { describe, expect, it } from 'vitest';
import { amount, dice, DOTS, dotsFor, ELEMENTS, placeIn, sharesOf, total } from '../src/core/made';

const E = (id: string) => ELEMENTS.find((e) => e.id === id)!;
describe('what a person is made of', () => {
  it('adds up to an adult of about 70 kg, and every element to a whole', () => {
    expect(total('weight') / 1000).toBeGreaterThan(68); expect(total('weight') / 1000).toBeLessThan(71);
    for (const e of ELEMENTS) expect(e.shares.reduce((a, b) => a + b, 0), e.id).toBeCloseTo(1, 6);
  });
  it('is a tenth hydrogen by weight, but mostly hydrogen by count', () => {
    expect(amount(E('H'), 'weight') / total('weight')).toBeCloseTo(0.1, 1);
    expect(amount(E('H'), 'atoms') / total('atoms')).toBeCloseTo(0.63, 1);
    expect(sharesOf(null, 'weight')[2]).toBeGreaterThan(0.6); expect(sharesOf(null, 'weight')[0]).toBeLessThan(0.12);
  });
  it('keeps the shares printed in Kobayashi et al. (2020)', () => {
    expect([E('C').shares[1], E('N').shares[1], E('Ca').shares[3], E('S').shares[3], E('Fe').shares[3]]).toEqual([0.49, 0.74, 0.39, 0.29, 0.6]);
  });
  it('gives each element its fair number of dots', () => {
    for (const by of ['weight', 'atoms'] as const) {
      const d = dotsFor(by);
      expect(d).toHaveLength(DOTS);
      ELEMENTS.forEach((e, i) => expect(Math.abs(d.filter((x) => x.element === i).length - (amount(e, by) / total(by)) * DOTS)).toBeLessThan(1));
      const n = d.filter((x) => ELEMENTS[x.element]!.id === 'N');
      expect(n.filter((x) => x.source === 1).length / n.length).toBeCloseTo(0.74, 1);
    }
  });
  it('keeps the dots inside a person-sized shape, iodine in the neck', () => {
    for (const { at } of dotsFor('weight')) { expect(at[1]).toBeGreaterThan(-0.02); expect(at[1]).toBeLessThan(1.8); expect(Math.abs(at[0])).toBeLessThan(0.45); }
    const y = placeIn(dice(3), 'neck')[1];
    expect(y).toBeGreaterThan(1.4); expect(y).toBeLessThan(1.57);
  });
});
