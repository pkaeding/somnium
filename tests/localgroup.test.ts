import { Constellation } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { worldToRaDec } from '../src/core/frames';
import { AU_PER_LY } from '../src/core/units';
import { dist, len } from '../src/core/vec';
import { deepPos } from '../src/data/deepsky';
import { galaxiesWithin, SMALL_GALAXIES, smallTarget } from '../src/data/localgroup';

const get = (name: string) => SMALL_GALAXIES.find((s) => s.name === name)!;
const con = (name: string) => { const { ra, dec } = worldToRaDec(get(name).pos); return Constellation(ra / 15, dec).name; };

describe('Local Group', () => {
  it.each(['Draco Dwarf', 'Ursa Minor Dwarf', 'Sculptor Dwarf', 'Sextans Dwarf', 'Carina Dwarf', 'Hercules Dwarf', 'Fornax Dwarf', 'Cetus Dwarf', 'Phoenix Dwarf',
    'Aquarius Dwarf', 'Tucana Dwarf', 'Coma Berenices Dwarf', 'Pisces Dwarf', 'Sagittarius Dwarf'])('%s is in the constellation it is named after', (n) => {
    expect(con(n)).toBe(n.replace(' Dwarf', ''));
  });
  it.each([['Leo I', 'Leo'], ['Leo II', 'Leo'], ['Leo IV', 'Leo'], ['Leo V', 'Leo'], ['Leo T', 'Leo'], ['Leo A', 'Leo'], ['Canes Venatici I', 'Canes Venatici'], ['Canes Venatici II', 'Canes Venatici'],
    ['Boötes I', 'Bootes'], ['Boötes II', 'Bootes'], ['Ursa Major I', 'Ursa Major'], ['Ursa Major II', 'Ursa Major'], ['Pisces II', 'Pisces'], ['Messier 110', 'Andromeda'], ['IC 10', 'Cassiopeia'], ['Barnard’s Galaxy', 'Sagittarius'], ['IC 1613', 'Cetus']])(
    '%s is in %s', (n, c) => expect(con(n)).toBe(c));
  it('has unique names, and every galaxy lies in the Local Group', () => {
    expect(new Set(SMALL_GALAXIES.map((s) => s.name)).size).toBe(SMALL_GALAXIES.length);
    for (const s of SMALL_GALAXIES) {
      expect(len(s.pos) / AU_PER_LY / s.distLy).toBeCloseTo(1, 9);
      expect(s.distLy, s.name).toBeGreaterThan(7e4);
      expect(s.distLy, s.name).toBeLessThan(4.6e6);
      expect(s.halfLy, s.name).toBeGreaterThan(60);
      expect(s.halfLy, s.name).toBeLessThan(9000);
    }
  });
  it('families: companions are near the giant they belong to', () => {
    for (const s of SMALL_GALAXIES) {
      const toAndromeda = dist(s.pos, deepPos.get('andromeda')!) / AU_PER_LY;
      if (s.family === 'mw') expect(s.distLy, s.name).toBeLessThan(9e5);
      if (s.family === 'm31') expect(toAndromeda, s.name).toBeLessThan(1.35e6);
    }
  });
  it('matches published sizes and light: Fornax 710 pc and 20 million Suns, Segue I a few hundred Suns', () => {
    expect(get('Fornax Dwarf').halfLy / 3.2616).toBeCloseTo(710, -1);
    expect(get('Fornax Dwarf').suns / 2e7).toBeCloseTo(1, 0);
    expect(get('Segue I').suns).toBeGreaterThan(200);
    expect(get('Segue I').suns).toBeLessThan(500);
  });
  it('counts outward', () => {
    expect(galaxiesWithin(6e4)).toBe(0);
    expect(galaxiesWithin(2.1e5)).toBeGreaterThan(8);
    expect(galaxiesWithin(4.6e6)).toBe(SMALL_GALAXIES.length + 4);
  });
  it('says what is real', () => {
    for (const s of SMALL_GALAXIES) expect(smallTarget(s).note).toMatch(/It shines like [\d,.]+( million)? Suns\. .*measured/);
  });
});
