import { describe, expect, it } from 'vitest';
import { rateLabel } from '../src/core/clock';
import { position, spin } from '../src/core/ephemeris';
import { equatorAxes, nextPass, periodMs, satellite, SATELLITES, satMag, satPosition, SAT_EPOCH, sight, sunlit, under } from '../src/core/satellites';
import { angle, len, norm, scale, type Vec3 } from '../src/core/vec';
import { surfaceNormal } from '../src/core/observer';
import { DEG } from '../src/core/units';

/** Name, time, latitude, longitude, distance from Earth's centre: from the standard SGP4 code (satellite.js 7.2). */
const REFERENCE: [string, number, number, number, number][] = [
  ['ISS (ZARYA)', 1797940800000, 43.71, -52.23, 6785],
  ['ISS (ZARYA)', 1798048800000, -49.98, -29.79, 6800],
  ['ISS (ZARYA)', 1798804800000, 19.33, -78.57, 6789],
  ['HST', 1797940800000, -13.82, -66.41, 6846],
  ['HST', 1798048800000, 18.18, -101.90, 6841],
  ['HST', 1798804800000, 0.64, 61.02, 6842],
  ['CSS (TIANHE)', 1797940800000, -14.52, -176.44, 6769],
  ['CSS (TIANHE)', 1798048800000, 18.35, -90.25, 6764],
  ['CSS (TIANHE)', 1798804800000, -40.00, 167.70, 6769],
  ['AQUA', 1797940800000, 8.08, 57.55, 7066],
  ['AQUA', 1798048800000, 73.25, 178.42, 7056],
  ['AQUA', 1798804800000, 56.77, 46.01, 7058],
  ['TDRS 3', 1797940800000, -11.00, -49.82, 42234],
  ['TDRS 3', 1798048800000, -5.52, -48.42, 41991],
  ['TDRS 3', 1798804800000, -11.84, -49.68, 42205],
];
// High satellites are stored without names: find TDRS 3 by its tilt.
const craft = (n: string) => (n === 'TDRS 3' ? SATELLITES.find((s) => Math.abs(s.inc / DEG - 12.4617) < 1e-6)! : satellite(n));
const at = (n: string, ms: number) => { const s = spin('earth', ms); return { s, p: satPosition(craft(n), ms, equatorAxes(s.pole)) }; };

describe('satellites', () => {
  it('agrees with the standard code', () => {
    let worst = 0;
    for (const [n, ms, lat, lon, r] of REFERENCE) {
      const { s, p } = at(n, ms);
      const off = angle(norm(p), surfaceNormal(s, lat, lon)) / DEG;
      const days = Math.abs(ms - SAT_EPOCH) / 86400000;
      worst = Math.max(worst, off);
      expect(off, `${n} after ${days} days`).toBeLessThan(0.4 + days * 0.12);
      expect(Math.abs(len(p) - r), n).toBeLessThan(25);
    }
    expect(worst).toBeLessThan(1.5);
  });
  it('has sensible orbits', () => {
    expect(SATELLITES.length).toBe(736);
    expect(periodMs(satellite('ISS (ZARYA)')) / 60000).toBeCloseTo(92.9, 0);
    for (const s of SATELLITES) {
      expect(s.a * (1 - s.e), s.name).toBeGreaterThan(6500);
      if (s.group === 'geo') expect(Math.abs(s.a - 42164), s.name).toBeLessThan(1000);
      if (s.group === 'gps') expect(Math.abs(s.a - 26560)).toBeLessThan(200);
    }
  });
  it('geostationary satellites hang over one spot', () => {
    const steady = SATELLITES.filter((s) => s.group === 'geo' && s.inc < 0.1 * DEG && s.e < 0.0005);
    expect(steady.length).toBeGreaterThan(100);
    for (const s of steady.slice(0, 40)) {
      const spot = (ms: number) => { const sp = spin('earth', ms); return under(satPosition(s, ms, equatorAxes(sp.pole)), sp).lon; };
      const d = Math.abs(spot(SAT_EPOCH) - spot(SAT_EPOCH + 7 * 3600e3));
      expect(Math.min(d, 360 - d)).toBeLessThan(0.3);
    }
  });
  it('knows sunlight from shadow', () => {
    const sun: Vec3 = [1, 0, 0];
    expect(sunlit([6800, 0, 0], sun)).toBe(1);
    expect(sunlit([-6800, 0, 0], sun)).toBe(0);
    expect(sunlit([-2000, 6700, 0], sun)).toBe(1);
  });
  it('is brighter when near and well lit', () => {
    const s = satellite('ISS (ZARYA)');
    expect(satMag(s, 500, 1)).toBeLessThan(satMag(s, 1500, 1));
    expect(satMag(s, 1000, Math.PI / 2)).toBeCloseTo(-1.8, 5);
    expect(satMag(s, 1000, 0.5)).toBeLessThan(satMag(s, 1000, 2.5));
  });
  it('finds passes that really can be seen', () => {
    for (const [lat, lon] of [[40.4, -3.7], [-33.9, 151.2], [51.5, -0.1], [1.35, 103.8]] as const) {
      const s = satellite('ISS (ZARYA)');
      const p = nextPass(s, lat, lon, SAT_EPOCH, 20);
      if (!p) continue;
      const toSun = norm(scale(position('earth', p.topMs), -1));
      const v = sight(s, lat, lon, p.topMs, toSun);
      expect(v.sunAlt).toBeLessThan(-5.5);
      expect(v.lit).toBeGreaterThan(0.4);
      expect(v.alt).toBeCloseTo(p.top, 0);
      expect(p.end - p.start).toBeLessThan(8 * 60000);
      expect(p.set - p.rise).toBeLessThan(13 * 60000);
    }
    expect(nextPass(satellite('ISS (ZARYA)'), 40.4, -3.7, SAT_EPOCH, 20)).not.toBeNull();
  });
  it('never finds one from where the orbit does not reach', () => expect(nextPass(satellite('HST'), 64, -21, SAT_EPOCH, 3)).toBeNull());
});

describe('speed label', () => {
  it('says the true speed', () => {
    expect([0, 1, 8, 120, 1800, 3600, 5 * 86400, -60].map(rateLabel)).toEqual(['paused', 'real time', '8× real time', '2 min/s', '30 min/s', '1 hour/s', '5 days/s', 'back 1 min/s']);
  });
});
