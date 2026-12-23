import { describe, expect, it } from 'vitest';
import { craft, EARTH_KM, EVENTS, homeward, lead, moon, ms, MOON_KM, north, outbound, shoot } from '../src/core/apollo';
import { moonOffset } from '../src/core/ephemeris';
import { KM_PER_AU } from '../src/core/units';
import { cross, dist, dot, len, scale, sub } from '../src/core/vec';

describe('the way to the Moon', () => {
  it('follows the real Moon', () => { for (const h of [0, 40.4, 120.7, 200]) expect(dist(moon(h).r, scale(moonOffset('moon', ms(h)), KM_PER_AU))).toBeLessThan(5); });
  it('leaves Earth at the logged speed, 10.83 km/s, and comes home at 11.03', () => {
    expect(len(outbound()[0]!.v)).toBeCloseTo(10.83, 1); expect(len(outbound()[0]!.r) - EARTH_KM).toBeCloseTo(334, -1); expect(outbound()[0]!.h).toBeCloseTo(EVENTS.away, 1);
    expect(len(homeward().at(-1)!.v)).toBeCloseTo(11.06, 1); expect(len(homeward().at(-1)!.r) - EARTH_KM).toBeLessThan(80);
  });
  it('is slowest where the log says: under 1 km/s as it nears the Moon, 62 hours out and 345,000 km away', () => {
    const c = craft(61.65); expect(len(c.v)).toBeGreaterThan(0.8); expect(len(c.v)).toBeLessThan(1.05); expect(Math.abs(len(c.r) - 345300)).toBeLessThan(8000);
  });
  it('arrives low behind the Moon at 2.5 km/s, going round it backwards', () => {
    const s = outbound().at(-1)!, m = moon(EVENTS.arrive), p = sub(s.r, m.r), v = sub(s.v, m.v);
    expect(len(p) - MOON_KM).toBeCloseTo(111, 0); expect(len(v)).toBeCloseTo(2.5, 1); expect(dot(cross(p, v), north)).toBeLessThan(0); expect(dot(p, m.r)).toBeGreaterThan(0);
  });
  it('joins up all the way', () => {
    for (let h = 0.05; h < EVENTS.home; h += 0.05) expect(dist(craft(h).r, craft(h - 0.05).r), `hour ${h}`).toBeLessThan(2100);
    const p = len(sub(craft(105).r, moon(105).r)) - MOON_KM; expect(p).toBeCloseTo(111, 0);
  });
  it('has to aim about 40 degrees ahead, and misses widely if it aims at the Moon', () => {
    expect(lead()).toBeGreaterThan(36); expect(lead()).toBeLessThan(44);
    const good = shoot(lead(), 0); expect(good.near).toBeLessThan(400); expect(good.ends).toBe('round');
    const bad = shoot(0, 0); expect(bad.near).toBeGreaterThan(1e5); expect(shoot(lead(), -60).near).toBeGreaterThan(2e4);
  });
});
