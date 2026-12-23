import { describe, expect, it } from 'vitest';
import { HOLE_STARS, holeKg, holeStar, inWords, SUN_KG, SYSTEMS, weigh, wouldTake } from '../src/core/weigh';
describe('weighing worlds', () => {
  it('gets every world right to 2%, whichever moon you use', () => { for (const s of SYSTEMS) for (const m of s.round) expect(Math.abs(weigh(m) / s.known - 1), `${s.name} by ${m.name}`).toBeLessThan(0.02); });
  it('makes moons run faster round something heavier', () => { const io = SYSTEMS[0]!.round[0]!; expect(wouldTake(io, weigh(io) * 4)).toBeCloseTo(io.days / 2); });
  it('finds four million Suns in the middle of the galaxy, from each star alone', () => { for (const s of HOLE_STARS) expect(Math.abs(holeKg(s) / SUN_KG / 4.3e6 - 1), s.name).toBeLessThan(0.06); expect(inWords(holeKg(HOLE_STARS[0]!))).toMatch(/^4\.[1-5] million Suns/); });
  it('swings S2 past at 120 times Earth’s distance and 7,700 km a second', () => { const p = holeStar(HOLE_STARS[0]!, 2018.38); expect((p.far / 1000) * 8277).toBeCloseTo(120, -1); expect(p.speed).toBeGreaterThan(7400); expect(p.speed).toBeLessThan(8000); });
});
