import * as A from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { armStrength, ARMS, armRadius, galaxyDensity, rng, sampleGalaxy } from '../src/core/galaxy';
import { worldToGal, worldToRaDec } from '../src/core/frames';
import { orbitPeriod, orbitPointE } from '../src/core/kepler';
import { perseidPeak, perseidRadiant, perseidZhr, streamNode, SWIFT_TUTTLE } from '../src/core/meteors';
import { bvToKelvin, distanceCensus, hasDistance, kelvinToRgb, magFrom, starDistPc, starPos, sunMagFrom, UNKNOWN_DISTANCE_PC } from '../src/core/stars';
import { AU_PER_PC, DEG } from '../src/core/units';
import { angle, len, scale } from '../src/core/vec';
import { raDecToWorld } from '../src/core/frames';
import { loadCatalog } from './helpers';

const { catalog, meta, find } = loadCatalog();

describe('star catalogue', () => {
  it('is sorted brightest first, starting with Sirius', () => {
    expect(find('Sirius')).toBe(0);
    expect(catalog.count).toBe(meta.count);
    let prev = -99;
    for (let i = 0; i < 2000; i++) {
      const m = magFrom(catalog, i, [0, 0, 0]);
      expect(m).toBeGreaterThanOrEqual(prev - 0.01);
      prev = m;
    }
  });
  it.each([['Vega', 279.235, 38.784, 0.03], ['Betelgeuse', 88.793, 7.407, 0.45], ['Polaris', 37.95, 89.264, 1.97]] as const)(
    '%s is at its published place and brightness', (name, ra, dec, mag) => {
      const i = find(name);
      expect(angle(starPos(catalog, i), raDecToWorld(ra, dec)) / DEG).toBeLessThan(0.02);
      expect(magFrom(catalog, i, [0, 0, 0])).toBeCloseTo(mag, 1);
    });
  it('leaves the Sun out', () => {
    for (let i = 0; i < 100; i++) expect(starDistPc(catalog, i)).toBeGreaterThan(1);
  });
  it('has all 88 constellations with real star indices', () => {
    expect(meta.constellations).toHaveLength(88);
    for (const c of meta.constellations) for (const l of c.lines) for (const i of l) expect(i).toBeLessThan(catalog.count);
    const orion = meta.constellations.find((c) => c.id === 'Ori')!;
    expect(orion.lines.flat()).toContain(find('Betelgeuse'));
    expect(orion.lines.flat()).toContain(find('Rigel'));
  });
  it('maps colour to temperature: Betelgeuse cool, Rigel hot, the Sun in between', () => {
    const k = (n: string) => bvToKelvin(catalog.bv[find(n)]!);
    expect(k('Betelgeuse')).toBeLessThan(4200);
    expect(k('Rigel')).toBeGreaterThan(9000);
    expect(bvToKelvin(0.656)).toBeGreaterThan(5500);
    expect(bvToKelvin(0.656)).toBeLessThan(6000);
    expect(kelvinToRgb(3500)[2]).toBeLessThan(kelvinToRgb(3500)[0]);
    expect(kelvinToRgb(15000)[0]).toBeLessThan(kelvinToRgb(15000)[2]);
  });
});

describe('Q12 and Q13: which stars do we see?', () => {
  const all = distanceCensus(catalog, 6.5, 1000);
  it('counts about nine thousand naked-eye stars', () => {
    expect(all.visible).toBeGreaterThan(8500);
    expect(all.visible).toBeLessThan(9300);
  });
  it('finds nearly all of them within 1000 pc, a sliver of the galaxy', () => {
    expect(all.within / (all.visible - all.unknown)).toBeGreaterThan(0.9);
  });
  it('keeps placeholder distances out of the distance figures', () => {
    expect(all.unknown).toBeGreaterThan(100);
    expect(all.farthest).toBeLessThan(UNKNOWN_DISTANCE_PC);
    expect(hasDistance(catalog, find('Sirius'))).toBe(true);
  });
});

describe('Q11: the sky from Alpha Centauri', () => {
  const eye = starPos(catalog, find('Rigil Kentaurus'));
  it('has the Sun as a first-magnitude star in Cassiopeia', () => {
    const { ra, dec } = worldToRaDec(scale(eye, -1));
    expect(A.Constellation(ra / 15, dec).symbol).toBe('Cas');
    expect(sunMagFrom(len(eye) * AU_PER_PC)).toBeCloseTo(0.45, 1);
  });
  it('moves Sirius next to Betelgeuse, but barely moves distant Rigel', () => {
    const shift = (n: string) => {
      const p = starPos(catalog, find(n));
      return angle(p, [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]]) / DEG;
    };
    expect(shift('Sirius')).toBeGreaterThan(20);
    expect(shift('Rigel')).toBeLessThan(1);
  });
});

describe('Q8: the Perseids', () => {
  it('has the comet on a 133 year orbit', () => {
    expect(orbitPeriod(SWIFT_TUTTLE) / 365.25).toBeGreaterThan(130);
    expect(orbitPeriod(SWIFT_TUTTLE) / 365.25).toBeLessThan(136);
  });
  it('crosses Earth\'s path rather than sharing it', () => {
    expect(len(streamNode.r)).toBeGreaterThan(0.93);
    expect(len(streamNode.r)).toBeLessThan(1.03);
    expect(Math.abs(streamNode.r[1])).toBeLessThan(1e-9);
    // The ellipse reaches far outside Neptune's orbit
    expect(len(orbitPointE(SWIFT_TUTTLE, Math.PI))).toBeGreaterThan(48);
  });
  it.each([2023, 2024, 2030])('peaks on August 11 to 13 in %d', (y) => {
    const d = new Date(perseidPeak(y));
    expect(d.getUTCMonth()).toBe(7);
    expect(d.getUTCDate()).toBeGreaterThanOrEqual(11);
    expect(d.getUTCDate()).toBeLessThanOrEqual(13);
  });
  it('derives the published radiant and speed from the velocities alone', () => {
    const r = perseidRadiant(perseidPeak(2024));
    expect(angle(r.dir, raDecToWorld(48, 58)) / DEG).toBeLessThan(2.5);
    expect(Math.abs(r.speedKmS - 59)).toBeLessThan(1.5);
    expect(A.Constellation(r.ra / 15, r.dec).symbol).toMatch(/Per|Cam|Cas/);
  });
  it('has about 100 meteors an hour at peak and few a month earlier', () => {
    expect(perseidZhr(perseidPeak(2024))).toBeCloseTo(100, 0);
    expect(perseidZhr(Date.UTC(2024, 6, 12))).toBeLessThan(2);
  });
});

describe('Q14: galaxy model', () => {
  const column = (l: number) => {
    let s = 0;
    for (let d = 0.05; d < 20; d += 0.05) {
      s += galaxyDensity([-8.2 + d * Math.cos(l * DEG), d * Math.sin(l * DEG), 0.02]).old * 0.05;
    }
    return s;
  };
  it('has more starlight toward the centre than away from it', () => expect(column(0)).toBeGreaterThan(5 * column(180)));
  it('is thin: dust is far weaker 500 pc above the plane', () => {
    expect(galaxyDensity([-8.2, 0, 0.5]).dust).toBeLessThan(0.02 * galaxyDensity([-8.2, 0, 0]).dust);
  });
  it('puts the near end of the bar at positive longitude', () => {
    expect(galaxyDensity([-2.5, 1.3, 0]).old).toBeGreaterThan(1.5 * galaxyDensity([-2.5, -1.3, 0]).old);
  });
  it('winds the arms the real way: Sagittarius is tangent near l=49, Carina near l=283', () => {
    const sgr = ARMS.find((a) => a.name.startsWith('Sagittarius'))!;
    const lons: number[] = [];
    for (let phi = -2 * Math.PI; phi < 2.5 * Math.PI; phi += 0.01) {
      const r = armRadius(sgr.r, phi);
      if (r > 4 && r < 9) lons.push(Math.atan2(r * Math.sin(phi), r * Math.cos(phi) + 8.2) / DEG);
    }
    const near = lons.filter((l) => Math.abs(l) < 88);
    // A log spiral of constant pitch is only an approximation: allow 10 degrees.
    expect(Math.abs(Math.max(...near) - 49)).toBeLessThan(10);
    expect(Math.abs(Math.min(...near) - (283 - 360))).toBeLessThan(10);
  });
  it('peaks on arms, with the Sun in the Orion Spur', () => {
    for (const a of ARMS.slice(1)) {
      const r = armRadius(a.r, Math.PI);
      expect(armStrength(-r, 0)).toBeGreaterThan(armStrength(-r * 1.13, 0));
    }
    expect(armStrength(-8.2, 0)).toBeGreaterThan(0.5);
    expect(armStrength(8.2, 0.01)).toBeLessThan(1.001);
  });
  it('samples the same flat disc every time', () => {
    const a = sampleGalaxy(3000, 7);
    expect(sampleGalaxy(3000, 7).position).toEqual(a.position);
    let thin = 0;
    for (let i = 0; i < 3000; i++) if (Math.abs(a.position[i * 3 + 2]!) < 1) thin++;
    expect(thin / 3000).toBeGreaterThan(0.9);
    const r = rng(3);
    expect(r()).not.toBe(r());
  });
  it('runs the stripe through the galactic plane', () => {
    expect(worldToGal(raDecToWorld(266.4, -28.94))[2]).toBeCloseTo(0, 2);
  });
});
