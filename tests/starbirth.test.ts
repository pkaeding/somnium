import { describe, expect, it } from 'vitest';
import { cloud, stars, step, SUNS } from '../src/core/starbirth';
const run = (warm: number, t = 1.8, seed = 2) => { const c = cloud(700, seed, warm); while (c.t < t) step(c, 0.012); return c; };
describe('a cloud becoming stars', () => {
  it('makes a crowd of stars of many sizes when cold', () => { const s = stars(run(0.35)); process.stderr.write(`Q cold ${s.length}: ${s.map((x) => x.toFixed(1)).join(' ')}\n`); expect(s.length).toBeGreaterThan(4); expect(s[0]! / s.at(-1)!).toBeGreaterThan(3); });
  it('makes few or none when it is too warm', () => { const s = stars(run(4)); process.stderr.write(`Q warm ${s.length} ${s.join(' ')}\n`); expect(s.length).toBeLessThan(3); });
  it('keeps all its weight', () => { const c = run(0.35, 1.2); let w = 0; for (let i = 0; i < c.n; i++) if (c.alive[i]) w += c.weight[i]!; expect(w * SUNS).toBeCloseTo(SUNS, 1); });
});
