import { describe, expect, it } from 'vitest';
import { evened, focusKm, LIFE_STARS, lifeAt, lifeStar, placeAtAge, stageLength, SUN_KM, widened } from '../src/core/life';
import { KM_PER_AU } from '../src/core/units';
import { TRACKS } from '../src/data/startracks';

const sun = lifeStar('1');
const steps = (n: number, k = 400) => Array.from({ length: k * n + 1 }, (_, i) => i / k);

describe('life of a star', () => {
  it('has clean tables', () => {
    for (const t of Object.values(TRACKS)) for (let i = 1; i < t.length; i++) {
      expect(t[i]![0]).toBeGreaterThan(t[i - 1]![0]);
      expect(t[i]![1]).toBeGreaterThanOrEqual(t[i - 1]![1]);
      expect(t[i]![2]).toBeLessThanOrEqual(t[i - 1]![2] + 0.002);
    }
  });
  it('gives today’s Sun at the Sun’s age', () => {
    const l = lifeAt(sun, placeAtAge(sun, 4.57e9));
    expect(l.stage.id).toBe('main');
    expect(l.radiusKm / SUN_KM).toBeCloseTo(1.02, 1);
    expect(Math.abs(l.kelvin - 5772)).toBeLessThan(120);
    expect(l.lum).toBeGreaterThan(0.95);
    expect(l.lum).toBeLessThan(1.15);
  });
  it('reproduces values printed in the original table', () => {
    // MIST rows at the tip of the first giant branch, and the last row.
    const tip = lifeAt(sun, 3 - 1e-9);
    expect(tip.radiusKm / SUN_KM).toBeCloseTo(172.7, -1);
    expect(tip.lum / 2387).toBeCloseTo(1, 1);
    const end = lifeAt(sun, 7);
    expect(end.mass).toBeCloseTo(0.54, 2);
    expect(end.radiusKm / 6371).toBeCloseTo(2.0, 0);
  });
  it('swells past Earth’s widened orbit only in the second swelling', () => {
    const inside = new Set(steps(7, 2000).map((p) => lifeAt(sun, p)).filter((l) => l.radiusKm > widened(1, sun, l.mass) * KM_PER_AU).map((l) => l.stage.id));
    expect([...inside]).toEqual(['giant2']);
  });
  it('heavier stars live shorter lives', () => {
    const ends = LIFE_STARS.map((s) => s.track.at(-1)![1]);
    expect(ends).toEqual([...ends].sort((a, b) => b - a));
  });
  it('spends most of life burning hydrogen', () => {
    for (const s of LIFE_STARS) expect(stageLength(s, 1.5)!.share, s.id).toBeGreaterThan(0.8);
  });
  it('age never runs backwards, and finding a place by age undoes it', () => {
    for (const s of LIFE_STARS) {
      let last = 0;
      for (const p of steps(s.stages.length, 60)) {
        const l = lifeAt(s, p);
        expect(l.years).toBeGreaterThanOrEqual(last);
        last = l.years;
        const back = lifeAt(s, placeAtAge(s, l.years));
        expect(Math.abs(back.years / l.years - 1), `${s.id} ${p}`).toBeLessThan(1e-3);
      }
    }
  });
  it('the close-up never jumps', () => {
    for (const s of LIFE_STARS) {
      let last = Math.log10(focusKm(s, 0));
      for (const p of steps(s.stages.length, 2000)) {
        const f = Math.log10(focusKm(s, p));
        expect(Number.isFinite(f)).toBe(true);
        expect(Math.abs(f - last), `${s.id} at ${p}`).toBeLessThan(0.35);
        last = f;
      }
    }
  });
  it('ends as the right thing', () => {
    expect(LIFE_STARS.map((s) => [lifeAt(s, 99).stage.id, lifeAt(s, 99).core])).toEqual([['main', 'star'], ['dwarf', 'star'], ['dwarf', 'star'], ['neutron', 'neutron'], ['hole', 'hole']]);
    expect(lifeAt(lifeStar('40'), 99).radiusKm).toBeCloseTo(44, 0);
  });
  it('a supernova fades and spreads; the gas round a white dwarf lights up late', () => {
    const big = lifeStar('15');
    expect(lifeAt(big, 3.9).shell!.km).toBeGreaterThan(lifeAt(big, 3.2).shell!.km * 100);
    expect(lifeAt(sun, 5.05).shell!.glow).toBeLessThan(0.2);
    expect(Math.max(...steps(1).map((f) => lifeAt(sun, 5 + f * 0.999).shell?.glow ?? 0))).toBeGreaterThan(0.8);
    expect(lifeAt(sun, 7).shell!.glow).toBe(0);
  });
  it('evening out keeps the order', () => expect(evened(1000 * SUN_KM) / evened(SUN_KM)).toBeCloseTo(3.98, 1));
});
