import { describe, expect, it } from 'vitest';
import { apart, centre, r200, run, start, type Who } from '../src/core/collision';
import { FRAMES, OWNER, STARS, Stars } from '../src/core/tidal';

const futures = (n: number, who?: readonly Who[]) => Array.from({ length: n }, (_, i) => run(start(i + 1), who, 100, 2));
const share = (f: ReturnType<typeof futures>) => f.filter((x) => x.crash !== null).length / f.length;
const median = (x: number[]) => x.sort((a, b) => a - b)[x.length >> 1]!;

// Hundreds of futures: a few seconds alone, longer when the computer is busy.
describe('the Milky Way and Andromeda', { timeout: 40_000 }, () => {
  it('starts from the measured distance and approach', () => {
    const f = run(start(0));
    expect(apart(f, 0)).toBeGreaterThan(740); expect(apart(f, 0)).toBeLessThan(780);
    // About 110 km/s is about 112 kpc in a billion years, and gravity adds a little.
    const closed = (who?: readonly Who[]) => { const g = run(start(0), who); return apart(g, 0) - apart(g, 1000); };
    expect(closed(['mw', 'm31'])).toBeGreaterThan(112); expect(closed(['mw', 'm31'])).toBeLessThan(135);
    // Part of today's speed is only our galaxy swinging about the Large Cloud, so it does not last.
    expect(closed()).toBeLessThan(closed(['mw', 'm31', 'm33']) - 20);
    expect(r200(1e12)).toBeGreaterThan(195); expect(r200(1e12)).toBeLessThan(220);
  });
  it('matches the odds and times of Sawala et al. (2025)', () => {
    const all = futures(500);
    // Theirs: just over half, half of the crashes by 7.6 billion years, 2% within 5 billion.
    expect(share(all)).toBeGreaterThan(0.48); expect(share(all)).toBeLessThan(0.63);
    const at = all.flatMap((x) => (x.crash === null ? [] : [x.crash]));
    expect(median(at)).toBeGreaterThan(7000); expect(median(at)).toBeLessThan(8300);
    expect(at.filter((t) => t < 5000).length / all.length).toBeLessThan(0.05);
    const pair = (a: number, b: number) => all.flatMap((x) => x.merged.filter((m) => m.a === a && m.b === b).map((m) => m.at));
    // Triangulum joins Andromeda in 86% of theirs, typically after 3.3; the Large Cloud joins us after 1.3.
    expect(pair(1, 2).length / 500).toBeGreaterThan(0.8); expect(median(pair(1, 2))).toBeGreaterThan(2700); expect(median(pair(1, 2))).toBeLessThan(3900);
    expect(pair(0, 3).length / 500).toBeGreaterThan(0.97); expect(Math.abs(median(pair(0, 3)) - 1300)).toBeLessThan(250);
  });
  it('needs Triangulum for a likely crash, and the Large Cloud works against it', () => {
    expect(share(futures(400, ['mw', 'm31', 'm33']))).toBeGreaterThan(0.6);
    expect(share(futures(400, ['mw', 'm31', 'lmc']))).toBeLessThan(0.45);
  });
  it('gives the same future for the same number', () => { expect(start(7).state).toEqual(start(7).state); expect(start(7).state).not.toEqual(start(8).state); });
  it('keeps a quiet galaxy’s stars at home, and throws some out in a crash', () => {
    const f = run(start(0), undefined, 5), s = new Stars();
    s.begin(f);
    while (s.ready < FRAMES) s.advance(1000);
    const spread = (frame: number, who: number) => {
      const c = centre(f, who, frame * 25), d: number[] = [];
      for (let k = 0; k < STARS; k++) if (OWNER[k] === who) d.push(Math.hypot(...[0, 1, 2].map((j) => s.frames[(frame * STARS + k) * 3 + j]! - c[j]!)));
      return d.sort((a, b) => a - b)[Math.floor(d.length * 0.95)]!;
    };
    expect(spread(0, 1)).toBeLessThan(28); expect(spread(80, 1)).toBeLessThan(32);
    expect(f.crash).not.toBeNull();
    expect(spread(FRAMES - 1, 1)).toBeGreaterThan(40);
  });
});
