import { describe, expect, it } from 'vitest';
import { position } from '../src/core/ephemeris';
import { probe, probeState } from '../src/core/probes';
import { kms, MEET, missed, nearest, paid, passing, placeOn, RJ, speeds, trip, turn, VOYAGER } from '../src/core/sling';
import { angle, dist, len, sub } from '../src/core/vec';

const DAY = 86400e3;
describe('stealing speed', () => {
  it('reads Voyager 2’s aim back from its path', () => { expect(VOYAGER.near).toBeCloseTo(10.1, 0); expect(Math.abs(VOYAGER.side)).toBeLessThan(40); });
  it('follows the real path past Jupiter', () => {
    const f = probe('v2').flybys.find((x) => x.planet === 'jupiter')!;
    for (const d of [-10, -3, 0, 3, 10]) { const a = passing(VOYAGER, d).r, row = probeState(probe('v2'), f.ms + d * DAY)!.r, b = sub(row, position('jupiter', f.ms + d * DAY)); expect(dist(a, b) / len(b), `day ${d}`).toBeLessThan(0.05); }
  });
  it('comes in and goes out at the same speed as Jupiter sees it', () => {
    const s = speeds(VOYAGER);
    expect(kms(passing(VOYAGER, -400).v)).toBeCloseTo(s.jupiter, 0); expect(kms(passing(VOYAGER, 400).v)).toBeCloseTo(kms(passing(VOYAGER, -400).v), 6);
    expect(angle(passing(VOYAGER, -4000).v, passing(VOYAGER, 4000).v) * 180 / Math.PI).toBeCloseTo(turn(VOYAGER.near), 0);
    expect(len(passing(VOYAGER, 0).r) / RJ).toBeCloseTo(VOYAGER.near, 6);
  });
  it('speeds up behind Jupiter and slows down in front', () => {
    const s = (near: number, side: number) => { const x = speeds({ near, side }); return x.after - x.before; };
    expect(s(10, 0)).toBeGreaterThan(5); expect(s(45, 180)).toBeLessThan(-4);
    // Too close in front and it is swung right round, so it stops losing.
    expect(s(2, 180)).toBeGreaterThan(s(45, 180)); expect(s(4, 0)).toBeGreaterThan(s(40, 0));
  });
  it('sends Voyager’s aim to Saturn in 1981, and out of the solar system', () => {
    const t = trip(speeds(VOYAGER).leaving), n = nearest(t, 'saturn');
    expect(n.au).toBeLessThan(0.05); expect(new Date(MEET + n.days * DAY).getUTCFullYear()).toBe(1981); expect(t.far).toBe(Infinity);
    for (const d of [200, 500]) expect(dist(placeOn(t, d).r, probeState(probe('v2'), MEET + d * DAY)!.r)).toBeLessThan(0.3);
  });
  it('would have fallen back without Jupiter', () => { const m = missed(); expect(m.far).toBeGreaterThan(5); expect(m.far).toBeLessThan(9); });
  it('can throw it inward, or up out of the plane', () => {
    expect(trip(speeds({ near: 45, side: 180 }).leaving, 1).near).toBeLessThan(0.5);
    expect(trip(speeds({ near: 22.7, side: -123 }).leaving, 1).tilt).toBeGreaterThan(35);
  });
  it('costs Jupiter next to nothing', () => { expect(paid(VOYAGER)).toBeGreaterThan(0.05); expect(paid(VOYAGER)).toBeLessThan(0.5); });
});
