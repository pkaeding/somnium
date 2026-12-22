import { describe, expect, it } from 'vitest';
import { position } from '../src/core/ephemeris';
import { exoOrigin, exoPlanetOffset, exoStarOffset } from '../src/core/exo';
import { reflectedMag, skyLimitMag } from '../src/core/photometry';
import { AU_PER_PC, DEG } from '../src/core/units';
import { angle, cross, dist, dot, len, scale, sub, type Vec3 } from '../src/core/vec';
import { blendPose, exoSystem, siteState, tripFraction, viewPose, type TargetRef, type View } from '../src/core/view';
import { BODY } from '../src/data/bodies';
import { EXO_SYSTEMS } from '../src/data/exoplanets';

const T = Date.UTC(2025, 0, 10);
const posOf = (t: TargetRef): Vec3 => (t.kind === 'body' ? position(t.id, T) : t.kind === 'point' ? t.pos : [0, 0, 0]);
const orbit: View = { mode: 'orbit', target: { kind: 'body', id: 'earth' }, yaw: 0.4, pitch: 0.3, dist: 0.001, fov: 50 };

describe('camera poses', () => {
  it('looks at the orbit target from the right distance with an upright horizon', () => {
    const p = viewPose(orbit, T, posOf);
    expect(dist(p.eye, position('earth', T))).toBeCloseTo(0.001, 9);
    expect(angle(p.forward, sub(position('earth', T), p.eye))).toBeLessThan(1e-6);
    expect(dot(p.up, p.forward)).toBeCloseTo(0, 9);
    expect(p.up[1]).toBeGreaterThan(0.9);
  });
  it('sits on the sunward side when locked to the Sun at yaw 0', () => {
    const p = viewPose({ ...orbit, yaw: 0, pitch: 0, lockSun: true }, T, posOf);
    expect(len(p.eye)).toBeLessThan(len(position('earth', T)));
  });
  it('tracks a body from the ground', () => {
    const p = viewPose({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: 40, lon: 0 }, az: 0, alt: 0, fov: 2, track: 'moon' }, T, posOf);
    expect(angle(p.forward, sub(position('moon', T), p.eye))).toBeLessThan(1e-9);
    expect(len(cross(p.forward, p.up))).toBeCloseTo(1, 9);
  });
});

describe('trips', () => {
  it('runs from 0 to 1 without going backwards, even across 14 orders of magnitude', () => {
    let prev = 0;
    for (let i = 0; i <= 200; i++) {
      const f = tripFraction(i / 200, 1e10, 1e-4, 1e10);
      expect(f).toBeGreaterThanOrEqual(prev);
      prev = f;
    }
    expect(prev).toBe(1);
  });
  it('starts and ends exactly at the two poses', () => {
    const a = viewPose(orbit, T, posOf);
    const b = viewPose({ ...orbit, target: { kind: 'body', id: 'neptune' } }, T, posOf);
    expect(dist(blendPose(a, b, 0).eye, a.eye)).toBeLessThan(1e-12);
    expect(dist(blendPose(a, b, 1).eye, b.eye)).toBeLessThan(1e-12);
    for (let t = 0; t <= 1; t += 0.1) expect(len(blendPose(a, b, t).up)).toBeCloseTo(1, 6);
  });
  it('survives turning right round', () => {
    const a = viewPose(orbit, T, posOf);
    const p = blendPose(a, { ...a, forward: scale(a.forward, -1) }, 0.5);
    expect(len(p.forward)).toBeCloseTo(1, 6);
    expect(p.forward.every(Number.isFinite)).toBe(true);
  });
});

describe('planet brightness', () => {
  const mag = (from: 'earth' | 'mars' | 'pluto', to: 'venus' | 'jupiter' | 'earth', t = T) =>
    reflectedMag(position(from, t), position(to, t), BODY[to].radiusKm, BODY[to].albedo);
  it('matches the almanac for January 2025', () => {
    expect(Math.abs(mag('earth', 'venus') - -4.5)).toBeLessThan(0.6);
    expect(Math.abs(mag('earth', 'jupiter') - -2.7)).toBeLessThan(0.4);
  });
  it('makes Earth a bright star from Mars', () => {
    expect(mag('mars', 'earth', Date.UTC(2024, 0, 1))).toBeLessThan(-0.5);
  });
});

describe('sky darkness', () => {
  it('hides stars by day and shows 6.5 at astronomical night', () => {
    expect(skyLimitMag(-18)).toBeCloseTo(6.5);
    expect(skyLimitMag(-40)).toBeCloseTo(6.5);
    expect(skyLimitMag(30)).toBeLessThan(-3);
  });
  it('brings bright stars out in totality but not in a deep partial eclipse', () => {
    expect(skyLimitMag(50, 1)).toBeGreaterThan(2);
    expect(skyLimitMag(50, 0.95)).toBeLessThan(-3);
  });
});

describe('exoplanets', () => {
  it.each(EXO_SYSTEMS.map((s) => [s.id, s] as const))('%s: you stand on the right planet at the right distance', (id, s) => {
    const st = siteState({ kind: 'exo', system: id, lat: 10, lon: 20 }, T);
    expect(len(exoOrigin(s)) / AU_PER_PC).toBeCloseTo(s.distPc, 6);
    // At 100 pc a double still resolves a few metres in AU terms
    expect(Math.abs(dist(st.eye, exoOrigin(s)) - s.planets[s.home]!.aAu)).toBeLessThan(0.002);
  });
  it('keeps the star fixed in the sky of a locked planet', () => {
    const s = exoSystem('trappist1');
    const altAt = (ms: number) => {
      const st = siteState({ kind: 'exo', system: s.id, lat: 0, lon: 60 }, ms);
      return angle(st.up, scale(exoPlanetOffset(s, s.home, ms), -1)) / DEG;
    };
    expect(altAt(T)).toBeCloseTo(60, 1);
    expect(altAt(T + 3.3 * 86400000)).toBeCloseTo(60, 1);
  });
  it('gives Kepler-16 two suns on opposite sides of their centre of mass', () => {
    const s = exoSystem('kepler16');
    const [a, b] = [exoStarOffset(s, 0, T), exoStarOffset(s, 1, T)];
    expect(dist(a, b)).toBeCloseTo(0.2243, 3);
    expect(angle(a, b)).toBeCloseTo(Math.PI, 6);
  });
  it('says 51 Pegasi b\'s sun covers about 600 times more sky than ours', () => {
    const s = exoSystem('peg51');
    expect(Math.abs((s.stars[0]!.radius / s.planets[0]!.aAu) ** 2 - 600)).toBeLessThan(60);
  });
});
