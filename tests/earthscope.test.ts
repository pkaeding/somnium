import { describe, expect, it } from 'vitest';
import { alike, ARRAYS, blur, CRACKLE, detail, EARTH_M, Imager, looks, M87, NIGHT_H, pieces, ring, seenFrom, START_MS, toM87, up, WAVE_M } from '../src/core/earthscope';
import { spin } from '../src/core/ephemeris';
import { surfaceNormal } from '../src/core/observer';
import { dot } from '../src/core/vec';

const arr = (id: string) => ARRAYS.find((a) => a.id === id)!.dishes;
const run = (id: string, n = 60) => { const p = new Imager(pieces(arr(id), NIGHT_H)); for (let i = 0; i < n; i++) p.step(); return p; };
describe('a telescope as big as the Earth', () => {
  it('needs the whole Earth to see the ring', () => {
    expect(detail(2 * EARTH_M)).toBeCloseTo(21, 0);
    expect(detail(2 * EARTH_M)).toBeLessThan(M87.ring); expect(detail(5e6)).toBeGreaterThan(M87.ring);
    expect(looks(0.08, 3.844e8)).toBeCloseTo(43, 0); // an orange on the Moon
  });
  it('agrees with the sky model on where the dishes are', () => {
    for (const d of arr('now')) for (const h of [0, 5, 11]) { const ms = START_MS + h * 36e5; expect(seenFrom(d, ms)[2] / EARTH_M).toBeCloseTo(dot(surfaceNormal(spin('earth', ms), d.lat, d.lon), toM87), 2); }
  });
  it('reaches the published 10,700 km, and never from the South Pole', () => {
    const far = Math.max(...pieces(arr('first'), NIGHT_H, 5).map((p) => Math.hypot(p.u, p.v) * WAVE_M)) / 1000;
    expect(far).toBeGreaterThan(10400); expect(far).toBeLessThan(11000);
    for (let h = 0; h < 24; h++) expect(up({ id: '', name: '', lat: -90, lon: 0 }, START_MS + h * 36e5)).toBe(false);
  });
  it('starts and ends the night with little to see', () => {
    expect(arr('first').filter((d) => up(d, START_MS)).map((d) => d.id)).toEqual(['spain']);
    expect(arr('first').filter((d) => up(d, START_MS + NIGHT_H * 36e5)).length).toBeLessThan(2);
  });
  it('gets nearer the truth with more dishes, and fits what was heard', () => {
    const truth = blur(ring(), 15), score = (id: string) => alike(blur(run(id).image, 15), truth);
    const s = ['one', 'two', 'first', 'now', 'all'].map(score);
    expect(s[0]).toBeLessThan(0.7); expect(s[1]).toBeLessThan(0.8); expect(s[2]).toBeGreaterThan(0.9); expect(s[2]).toBeGreaterThan(s[1]! + 0.1); expect(s[3]).toBeGreaterThan(s[2]! - 0.02); expect(s[4]).toBeGreaterThan(0.96);
    expect(run('first').misfit()).toBeLessThan(1.5 * CRACKLE); // as well as the crackle lets it
  });
});
