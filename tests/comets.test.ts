import { describe, expect, it } from 'vitest';
import { activity, COMET, cometPath, cometState, cometYears, COMETS, grainPos, kmPerSecond, perihelion } from '../src/core/comets';
import { cross, dist, dot, len, norm, sub, type Vec3 } from '../src/core/vec';

const jd = (d: number) => (d - 2440587.5) * 86400000;
/** JPL Horizons, heliocentric ecliptic J2000, AU. Independent of the elements: it includes every planet's pull. */
const JPL: [string, number, Vec3, number][] = [
  ['halley-1986', 2446000.5, [-0.1846182623626455, 5.774931408092991, -1.006882860911096], 0.02],
  ['halley-1986', 2446470.5, [0.3423337950487022, -0.446592541721036, 0.1677969814871451], 1e-4],
  ['halley-1986', 2446600.5, [-2.230714260536716, -0.277882065397837, -0.5654230995613022], 0.005],
  ['halley-1986', 2447500.5, [-8.285347664176122, 4.573634745211024, -3.027440638610282], 0.05],
  ['halley-2061', 2473800.5, [0.5845748457651618, 3.495091928564902, -0.4155068828105705], 0.01],
  ['halley-2061', 2474200.5, [-2.681694200257337, -0.07842191648764647, -0.7385314873384808], 0.005],
  ['hale-bopp', 2450100.5, [1.197669867046384, -5.433161091751769, -0.1862235090207561], 0.03],
  ['hale-bopp', 2450500.5, [0.06524326652210016, -0.243628565445006, 1.115682954337960], 1e-3],
  ['hale-bopp', 2451000.5, [-0.1866990036847927, 0.5786189328671845, -5.732044571184217], 0.03],
  ['neowise', 2458900.5, [-1.691906230290546, 0.2388457293226776, -1.974883084832302], 0.01],
  ['neowise', 2459080.5, [-0.2863147426556684, -1.103302493959997, 0.3518297657229810], 0.002],
  ['encke', 2460100.5, [2.151111426971448, 0.4887739522421525, 0.2769872579365934], 0.01],
  ['encke', 2461400.5, [0.7792408460660611, 0.6973744781458279, 0.1943176951712635], 0.05],
];

describe('comet orbits', () => {
  it.each(JPL)('%s at JD %d matches JPL', (id, d, [x, y, z], tol) => {
    // Their axes to ours: Y up is the ecliptic pole.
    expect(dist(cometState(COMET(id), jd(d)).r, [x, z, -y])).toBeLessThan(tol);
  });
  it('periods: Halley about 75 years, Encke 3.3, Hale-Bopp thousands', () => {
    expect(cometYears(COMET('halley-1986'))).toBeCloseTo(76, 0);
    expect(cometYears(COMET('encke'))).toBeCloseTo(3.3, 1);
    expect(cometYears(COMET('hale-bopp'))).toBeGreaterThan(2000);
  });
  it('Halley rounds the Sun at 54 km a second, going backwards compared with the planets', () => {
    const c = COMET('halley-1986');
    const { r, v } = cometState(c, perihelion(c));
    expect(len(r)).toBeCloseTo(0.587, 3);
    expect(kmPerSecond(v)).toBeCloseTo(54.5, 0);
    expect(cross(r, v)[1]).toBeLessThan(0);
  });
  it('the path passes through the comet and stops where asked', () => {
    for (const c of COMETS) {
      const p = cometPath(c, 800, 5);
      for (const x of p) expect(len(x)).toBeLessThan(5.01);
      expect(Math.min(...p.map(len))).toBeCloseTo(c.el[1], 3);
      const now = cometState(c, perihelion(c) + 20 * 86400000).r;
      expect(Math.min(...p.map((x) => dist(x, now)))).toBeLessThan(0.03);
    }
  });
});

describe('comet tails', () => {
  const c = COMET('halley-1986');
  const ms = perihelion(c) + 25 * 86400000;
  it('a grain that sunlight does not push stays with the comet', () => {
    expect(dist(grainPos(c, ms, { beta: 0, age: 20 }, 200), cometState(c, ms).r)).toBeLessThan(1e-3);
  });
  it('the usual step count is fine enough', () => {
    for (const age of [5, 20, 60]) expect(dist(grainPos(c, ms, { beta: 0.5, age }), grainPos(c, ms, { beta: 0.5, age }, 600))).toBeLessThan(0.03);
  });
  it('pushed dust ends up away from the Sun and behind the comet, so the tail curves', () => {
    const { r, v } = cometState(c, ms);
    for (const beta of [0.2, 0.5, 0.8]) {
      const off = sub(grainPos(c, ms, { beta, age: 15 }), r);
      expect(dot(off, norm(r))).toBeGreaterThan(0);
      const side = norm(cross(cross(r, v), r)); // across the Sun line, the way the comet is going
      expect(dot(off, side)).toBeLessThan(0);
    }
  });
  it('is quiet far from the Sun and busy near it', () => {
    expect(activity(0.6)).toBe(1);
    expect(activity(1.5)).toBeGreaterThan(0.2);
    expect(activity(5)).toBeLessThan(0.001);
  });
});
