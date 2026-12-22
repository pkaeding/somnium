import { describe, expect, it } from 'vitest';
import { apart, chirp, edge, FIRST, FROM, heard, left, lost, moment, PEAK, recorded, ring, sound, STRETCH, TO, total, touching, turns, wave } from '../src/core/ripples';

describe('ripples in space', () => {
  it('matches the published figures for the first pair', () => {
    expect(chirp(FIRST)).toBeCloseTo(28.6, 0); expect(lost(FIRST)).toBeCloseTo(3.1, 1); expect(total(FIRST) - lost(FIRST)).toBeCloseTo(63.1, 0);
    expect(ring(FIRST).hz / STRETCH).toBeGreaterThan(235); expect(ring(FIRST).hz / STRETCH).toBeLessThan(265); expect(ring(FIRST).fade * STRETCH * 1000).toBeCloseTo(4, 0);
    expect(edge(35.6)).toBeCloseTo(105, 0);
  });
  it('closes in faster and faster', () => {
    for (const km of [2000, 1000, 500]) expect(apart(FIRST, left(FIRST, km))).toBeCloseTo(km, 6);
    expect(left(FIRST, 1000) / left(FIRST, 500)).toBeCloseTo(16, 6); expect(turns(FIRST, 400)).toBeGreaterThan(turns(FIRST, 800));
    // About 0.2 s from 35 Hz, as in the discovery paper.
    expect(heard(FIRST)).toBeGreaterThan(0.12); expect(heard(FIRST)).toBeLessThan(0.45); expect(heard({ a: 1.4, b: 1.4 })).toBeGreaterThan(30);
  });
  it('runs smoothly through the moment they touch', () => {
    const e = 1e-7, [a, b] = [moment(FIRST, -e), moment(FIRST, e)];
    expect(a.km).toBeCloseTo(touching(FIRST), 0); expect(b.km).toBe(0); expect(a.angle).toBeCloseTo(0, 3); expect(b.angle).toBeCloseTo(0, 3); expect(a.hz).toBeCloseTo(b.hz, 0); expect(a.size).toBeCloseTo(b.size, 2);
    // The angle must turn at half the pitch of the waves, before and after.
    for (const t of [-0.1, -0.01, 0.002, 0.01]) { const d = 1e-6; expect((moment(FIRST, t + d).angle - moment(FIRST, t - d).angle) / (2 * d) / Math.PI / moment(FIRST, t).hz, `at ${t}`).toBeCloseTo(1, 2); }
    expect(Math.abs(wave(FIRST, 0.1))).toBeLessThan(1e-6);
  });
  it('has the real recording, with both detectors telling the same story', () => {
    expect(TO - FROM).toBeCloseTo(0.21, 2); expect(PEAK).toBeCloseTo(0.423, 2);
    let [hh, ff, ll, hf, hl] = [0, 0, 0, 0, 0];
    for (let t = 0.35; t < 0.44; t += 0.0005) { const [h, l, f] = [recorded.hanford(t)!, recorded.livingston(t)!, recorded.fitted(t)!]; hh += h * h; ll += l * l; ff += f * f; hf += h * f; hl += h * l; }
    expect(hf / Math.sqrt(hh * ff)).toBeGreaterThan(0.85); expect(hl / Math.sqrt(hh * ll)).toBeGreaterThan(0.6);
    expect(recorded.hanford(0)).toBeNull();
  });
  it('makes sound that is never too loud and starts and ends softly', () => {
    const s = sound(recorded.hanford, FROM, TO, 1, 8000);
    expect(s.length).toBeCloseTo(0.21 * 8000, -2); expect(Math.max(...s.map(Math.abs))).toBeLessThanOrEqual(0.7001); expect(s[0]).toBe(0); expect(Math.abs(s.at(-1)!)).toBeLessThan(0.01);
    expect(sound(recorded.hanford, FROM, TO, 4, 8000).length).toBeCloseTo(s.length / 4, -1);
  });
});
