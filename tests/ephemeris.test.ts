import { describe, expect, it } from 'vitest';
import { SimClock, MAX_MS } from '../src/core/clock';
import { worldToEcl } from '../src/core/frames';
import { moonOffset, osculatingOrbit, position, relativeState, spin } from '../src/core/ephemeris';
import { orbitNormal, orbitPeriod, orbitState, solveKepler } from '../src/core/kepler';
import { bodyFrame, altAz, altAzToWorld, localFrame, surfaceNormal } from '../src/core/observer';
import { DEG, KM_PER_AU } from '../src/core/units';
import { angle, cross, dist, dot, len, norm, scale, sub } from '../src/core/vec';
import { BODIES, PLANETS, type BodyId } from '../src/data/bodies';
import { raDecToWorld } from '../src/core/frames';

const T = Date.UTC(2024, 0, 1);
// JPL Horizons, heliocentric ecliptic J2000, JD 2460310.5 TDB (69 s from UT, which is negligible here).
const HORIZONS: [BodyId, number, number, number][] = [
  ['earth', -0.1658512460, 0.9692307825, -0.0000549152],
  ['moon', -0.1683108568, 0.9703439788, 0.0001133847],
  ['mars', -0.2933582836, -1.4511231040, -0.0232156198],
  ['jupiter', 3.4931704253, 3.5550431319, -0.0929206599],
  ['neptune', 29.8429829378, -1.7909063131, -0.6508479774],
  ['pluto', 17.2099734488, -30.3386439337, -1.7293365169],
];

describe('positions against JPL Horizons', () => {
  it.each(HORIZONS)('%s', (id, x, y, z) => {
    const p = worldToEcl(position(id, T));
    const r = Math.hypot(x, y, z);
    // One arcminute as seen from the Sun: a thirtieth of the Moon's width.
    expect(dist(p, [x, y, z]) / r).toBeLessThan(1 * DEG / 60);
  });
  it('has the Moon in the right direction from Earth to 0.05 degrees', () => {
    const m = worldToEcl(moonOffset('moon', T));
    expect(angle(m, [-0.1683108568 + 0.1658512460, 0.9703439788 - 0.9692307825, 0.0001133847 + 0.0000549152]) / DEG).toBeLessThan(0.05);
  });
  it('has Charon where Horizons does', () => {
    const c = worldToEcl(moonOffset('charon', T));
    const truth = [-0.00004209460, 0.00002938516, 0.00012050878] as const;
    expect(angle(c, truth) / DEG).toBeLessThan(3);
  });
});

describe('orbits', () => {
  it('solves Kepler for circular through comet-like orbits', () => {
    for (const e of [0, 0.2, 0.85, 0.99]) for (const M of [-3, -0.01, 0.001, 1, 3.1]) {
      const E = solveKepler(M, e);
      expect(E - e * Math.sin(E)).toBeCloseTo(M, 10);
    }
  });
  it('reproduces the state it was built from', () => {
    for (const id of [...PLANETS, 'pluto', 'moon', 'io'] as BodyId[]) {
      const s = relativeState(id, T);
      const o = osculatingOrbit(id, T);
      expect(dist(orbitState(o, o.epoch).r, s.r) / len(s.r)).toBeLessThan(1e-6);
    }
  });
  it.each([['mercury', 7.0], ['venus', 3.4], ['earth', 0], ['mars', 1.85], ['jupiter', 1.3], ['saturn', 2.49], ['uranus', 0.77], ['neptune', 1.77], ['pluto', 17.1]] as [BodyId, number][])(
    '%s is tilted %f degrees to the ecliptic', (id, incl) => {
      expect(Math.acos(Math.min(1, orbitNormal(osculatingOrbit(id, T))[1])) / DEG).toBeCloseTo(incl, 0);
    });
  it('gives Earth a one-year orbit and the Moon a 27 day one', () => {
    expect(orbitPeriod(osculatingOrbit('earth', T))).toBeGreaterThan(362);
    expect(orbitPeriod(osculatingOrbit('earth', T))).toBeLessThan(369);
    expect(orbitPeriod(osculatingOrbit('moon', T))).toBeGreaterThan(25);
    expect(orbitPeriod(osculatingOrbit('moon', T))).toBeLessThan(30);
  });
  it('sends every planet round the same way', () => {
    for (const id of PLANETS) expect(orbitNormal(osculatingOrbit(id, T))[1]).toBeGreaterThan(0.99);
  });
});

describe('rotation', () => {
  it('turns Earth once per sidereal day', () => {
    const a = spin('earth', T).prime;
    expect(angle(a, spin('earth', T + 86164091).prime) / DEG).toBeLessThan(0.01);
    expect(angle(a, spin('earth', T + 6 * 3600e3).prime) / DEG).toBeCloseTo(90.25, 1);
  });
  it.each([['mars', 360 - 38.276257, 2.766939], ['moon', 304.133411, -1.554138]] as [BodyId, number, number][])(
    'has the Sun over the same spot on %s as Horizons does', (id, lon, lat) => {
      // Horizons reports the globe as seen from Earth, so step back by the light travel time.
      const lt = (dist(position(id, T), position('earth', T)) / 173.1446) * 86400000;
      const n = surfaceNormal(spin(id, T - lt), lat, lon);
      expect(angle(n, scale(position(id, T - lt), -1)) / DEG).toBeLessThan(0.3);
    });
  it('gives orthonormal axes for every body', () => {
    for (const b of BODIES) {
      const s = spin(b.id, T);
      expect(len(s.pole)).toBeCloseTo(1, 9);
      expect(len(s.prime)).toBeCloseTo(1, 9);
      expect(dot(s.pole, s.prime)).toBeCloseTo(0, 9);
    }
  });
  it('puts the Sun overhead near Greenwich at noon UT', () => {
    // Equinox 2024-03-20, sub-solar longitude is about +1.8 degrees (equation of time -7.4 min).
    const f = bodyFrame('earth', Date.UTC(2024, 2, 20, 12), 0, 1.85);
    expect(altAz(f, scale(f.origin, -1)).alt).toBeGreaterThan(89.5);
  });
  it('sees Polaris at an altitude equal to latitude, due north', () => {
    const { alt, az } = altAz(bodyFrame('earth', T, 40, -90), raDecToWorld(37.95, 89.264));
    expect(Math.abs(alt - 40)).toBeLessThan(0.8);
    expect(Math.min(az, 360 - az)).toBeLessThan(1.2);
  });
  it('keeps one face of the Moon toward Earth, wobbling by no more than libration', () => {
    let max = 0;
    for (let d = 0; d < 60; d++) {
      const t = T + d * 86400000;
      const off = angle(spin('moon', t).prime, scale(moonOffset('moon', t), -1)) / DEG;
      max = Math.max(max, off);
      expect(off).toBeLessThan(11);
    }
    expect(max).toBeGreaterThan(4); // libration is really there
  });
  it('locks Pluto and Charon face to face', () => {
    for (const d of [0, 1.7, 4]) {
      const t = T + d * 86400000;
      const c = norm(moonOffset('charon', t));
      expect(dot(spin('pluto', t).prime, c)).toBeCloseTo(1, 6);
      expect(dot(spin('charon', t).prime, c)).toBeCloseTo(-1, 6);
    }
  });
});

describe('observer', () => {
  it('round-trips altitude and azimuth in a right-handed frame', () => {
    const f = localFrame(spin('mars', T), 3389.5, 23, 77);
    const r = altAz(f, altAzToWorld(f, 31, 211));
    expect(r.alt).toBeCloseTo(31, 6);
    expect(r.az).toBeCloseTo(211, 6);
    expect(dot(cross(f.east, f.north), f.up)).toBeCloseTo(1, 9);
    expect(len(f.offset) * KM_PER_AU).toBeCloseTo(3389.5, 3);
  });
  it('moves the Sun from east to west', () => {
    const sunAz = (h: number) => {
      const f = bodyFrame('earth', Date.UTC(2024, 2, 20, h), 40, 0);
      return altAz(f, scale(f.origin, -1)).az;
    };
    expect(sunAz(7)).toBeLessThan(120);
    expect(sunAz(17)).toBeGreaterThan(240);
  });
  it('is relative to the body centre', () => {
    const f = bodyFrame('earth', T, 10, 10);
    expect(dist(sub(f.origin, f.offset), position('earth', T))).toBeLessThan(1e-12);
  });
});

describe('clock', () => {
  it('advances by rate, pauses, and stops at the end of the valid range', () => {
    const c = new SimClock(T);
    c.rate = 3600;
    c.tick(2);
    expect(c.ms - T).toBe(7200e3);
    c.playing = false;
    c.tick(2);
    expect(c.ms - T).toBe(7200e3);
    c.ms = MAX_MS - 1;
    c.playing = true;
    c.tick(10);
    expect(c.ms).toBe(MAX_MS);
    expect(c.playing).toBe(false);
    expect(() => { c.ms = NaN; }).toThrow(RangeError);
  });
});
