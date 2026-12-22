import { describe, expect, it } from 'vitest';
import { eclToWorld, eqjToWorld, galactocentricToWorld, galToWorld, GAL_AXES_WORLD, lbToWorld, raDecToWorld, SUN_GC, worldToEcl, worldToEqj, worldToGal, worldToGalactocentric, worldToRaDec } from '../src/core/frames';
import { angle, cross, dot, len, rotateAbout, type Vec3 } from '../src/core/vec';
import { AU_PER_KPC, DEG, formatDistance, formatLightTime } from '../src/core/units';

const close = (a: Vec3, b: Vec3, d = 9) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, d));
const v: Vec3 = [0.3, -1.2, 2.5];

describe('frames', () => {
  it('round-trips every conversion', () => {
    close(worldToEcl(eclToWorld(v)), v);
    close(worldToEqj(eqjToWorld(v)), v);
    close(worldToGal(galToWorld(v)), v, 8);
    close(worldToGalactocentric(galactocentricToWorld(v)), v, 7);
  });
  it('is right-handed, so nothing on screen is mirrored', () => {
    close(cross(eclToWorld([1, 0, 0]), eclToWorld([0, 1, 0])), eclToWorld([0, 0, 1]));
    close(cross(eqjToWorld([1, 0, 0]), eqjToWorld([0, 1, 0])), eqjToWorld([0, 0, 1]));
    close(cross(GAL_AXES_WORLD[0], GAL_AXES_WORLD[1]), GAL_AXES_WORLD[2], 8);
  });
  it('puts the celestial pole 23.44 degrees from the ecliptic pole', () => {
    expect(angle(raDecToWorld(0, 90), [0, 1, 0]) / DEG).toBeCloseTo(23.4393, 3);
  });
  it('puts the galactic centre and pole at their published J2000 coordinates', () => {
    const gc = worldToRaDec(lbToWorld(0, 0));
    expect(gc.ra).toBeCloseTo(266.405, 2);
    expect(gc.dec).toBeCloseTo(-28.936, 2);
    const ngp = worldToRaDec(lbToWorld(0, 90));
    expect(ngp.ra).toBeCloseTo(192.859, 2);
    expect(ngp.dec).toBeCloseTo(27.128, 2);
  });
  it('tilts the solar system about 60 degrees to the galactic plane', () => {
    expect(Math.acos(dot(GAL_AXES_WORLD[2], [0, 1, 0])) / DEG).toBeCloseTo(60.2, 1);
  });
  it('places the galactic centre 8.2 kpc from the Sun', () => {
    expect(len(galactocentricToWorld([0, 0, SUN_GC[2]])) / AU_PER_KPC).toBeCloseTo(8.2, 6);
  });
});

describe('vec and units', () => {
  it('rotates right-handed', () => close(rotateAbout([1, 0, 0], [0, 1, 0], Math.PI / 2), [0, 0, -1]));
  it('formats distances and light time in sensible units', () => {
    expect(formatDistance(384400 / 149597870.7)).toBe('384,400 km');
    expect(formatDistance(0.05)).toBe('7.48 million km');
    expect(formatDistance(39.5)).toBe('39.5 AU');
    expect(formatDistance(268000)).toBe('4.24 light-years');
    expect(formatLightTime(1)).toBe('8.32 minutes');
    expect(formatLightTime(384400 / 149597870.7)).toBe('1.28 seconds');
  });
});
