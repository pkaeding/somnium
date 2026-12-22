import * as A from 'astronomy-engine';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { position, spin } from '../src/core/ephemeris';
import { raDecToWorld } from '../src/core/frames';
import {
  dayLength, formatYear, fromEarth, lastNewMoon, marsStations, moonPhase, nextOpposition, noonSunHeight, phaseName, polePointing, repole,
  seasonDates, starsAtLightAge, sunDeclination, tiltSpin, zodiacSpeed,
} from '../src/core/motion';
import { decodeStars, starDistPc, starPos } from '../src/core/stars';
import { DEG, LY_PER_PC } from '../src/core/units';
import { angle, cross, dot, len, norm, scale, sub, type Vec3 } from '../src/core/vec';
import { skyView, viewPose } from '../src/core/view';
import { formatDay } from '../src/scenes/motion';
import { loadCatalog } from './helpers';

const DAY = 86400000;
const { catalog, meta, find } = loadCatalog();
const buf = (f: string) => { const b = readFileSync(`public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const moving = decodeStars(buf('stars.bin'), buf('velocities.bin'));

describe('Moon phases', () => {
  // Published phase times (USNO): January 2025.
  it.each([
    [Date.UTC(2025, 0, 6, 23, 56), 'First quarter', 0.5], [Date.UTC(2025, 0, 13, 22, 27), 'Full moon', 1],
    [Date.UTC(2025, 0, 21, 20, 31), 'Last quarter', 0.5], [Date.UTC(2025, 0, 29, 12, 36), 'New moon', 0],
  ])('matches the almanac at %d: %s', (ms, name, lit) => {
    const p = moonPhase(ms);
    expect(p.name).toBe(name);
    expect(p.lit).toBeCloseTo(lit, 1);
  });
  it('finds the new moon before a date', () => {
    expect(Math.abs(lastNewMoon(Date.UTC(2025, 1, 10)) - Date.UTC(2025, 0, 29, 12, 36))).toBeLessThan(120000);
  });
  it('names the stages in between, and wraps', () => {
    expect([45, 135, 225, 315, 359, 1].map(phaseName)).toEqual(['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent', 'New moon', 'New moon']);
  });
  it('puts a quarter moon nowhere near the line of Earth\'s shadow', () => {
    const ms = Date.UTC(2025, 0, 6, 23, 56);
    const e = position('earth', ms);
    expect(angle(sub(position('moon', ms), e), e) / DEG).toBeGreaterThan(85);
  });
});

describe('seasons', () => {
  const june = Date.UTC(2025, 5, 21, 2, 42);
  const december = Date.UTC(2025, 11, 21, 15, 3);
  it('puts the solstices and equinoxes at their published times', () => {
    const [mar, jun, sep, dec] = seasonDates(2025).map((s) => s.ms) as [number, number, number, number];
    for (const [got, want] of [[mar, Date.UTC(2025, 2, 20, 9, 1)], [jun, june], [sep, Date.UTC(2025, 8, 22, 18, 19)], [dec, december]] as const) expect(Math.abs(got - want)).toBeLessThan(120000);
  });
  it('has the Sun over the tropics at the solstices', () => {
    expect(sunDeclination(june, spin('earth', june).pole)).toBeCloseTo(23.44, 1);
    expect(sunDeclination(december, spin('earth', december).pole)).toBeCloseTo(-23.44, 1);
  });
  it('gives London its published longest and shortest days', () => {
    expect(dayLength(51.5, 23.44)).toBeCloseTo(16 + 38 / 60, 1);
    expect(dayLength(51.5, -23.44)).toBeCloseTo(7 + 50 / 60, 1);
    expect(noonSunHeight(51.5, 23.44)).toBeCloseTo(61.9, 1);
    expect(noonSunHeight(-33.9, 23.44)).toBeCloseTo(32.7, 1);
  });
  it('has midnight sun and polar night, and words for them', () => {
    expect(dayLength(75, 23.44)).toBe(24);
    expect(dayLength(75, -23.44)).toBe(0);
    expect(formatDay(24)).toContain('never sets');
    expect(formatDay(9.29)).toBe('9 h 17 min');
    expect(formatDay(9.999)).toBe('10 h 00 min');
  });
  it('is nearest the Sun in January, so distance is not the reason', () => {
    expect(len(position('earth', Date.UTC(2025, 0, 4)))).toBeLessThan(0.9834);
    expect(len(position('earth', Date.UTC(2025, 6, 3)))).toBeGreaterThan(1.0166);
  });
  it('keeps the axis pointing the same way all year', () => {
    expect(angle(spin('earth', june).pole, spin('earth', december).pole) / DEG).toBeLessThan(0.01);
  });
  it('can lean Earth by any amount: no tilt, no seasons; 90 degrees, Sun over the pole', () => {
    const s = spin('earth', june);
    expect(sunDeclination(june, tiltSpin(s, 0).pole)).toBeCloseTo(0, 2);
    expect(sunDeclination(june, tiltSpin(s, 90).pole)).toBeGreaterThan(89.5);
    expect(angle(tiltSpin(s, 23.44).pole, s.pole) / DEG).toBeLessThan(0.01);
    const t = tiltSpin(s, 60);
    expect(dot(t.pole, t.prime)).toBeCloseTo(0, 9);
  });
});

describe('retrograde Mars', () => {
  // Published dates of opposition and of the turning points either side.
  it.each([
    ['2022', [2022, 11, 8], [2022, 9, 30], [2023, 0, 12]],
    ['2025', [2025, 0, 16], [2024, 11, 7], [2025, 1, 24]],
    ['2027', [2027, 1, 19], [2027, 0, 10], [2027, 3, 1]],
  ] as const)('turns round on the published dates in %s', (_y, opp, start, end) => {
    const near = (ms: number, [y, m, d]: readonly [number, number, number]) => expect(Math.abs(ms - Date.UTC(y, m, d, 12))).toBeLessThan(1.6 * DAY);
    const o = nextOpposition(Date.UTC(opp[0], opp[1], opp[2]) - 60 * DAY);
    near(o, opp);
    const s = marsStations(o);
    near(s.start, start);
    near(s.end, end);
  });
  it('goes backwards at opposition and forwards well away from it', () => {
    const o = nextOpposition(Date.UTC(2026, 11, 21));
    expect(zodiacSpeed('mars', o)).toBeLessThan(-0.3);
    expect(zodiacSpeed('mars', o - 100 * DAY)).toBeGreaterThan(0.2);
    expect(A.Constellation(...((e) => [e.ra, e.dec] as const)(A.EquatorFromVector(A.GeoVector(A.Body.Mars, new Date(o), true)))).symbol).toBe('Leo');
  });
  it('holds the sky still while the clock runs', () => {
    const v = skyView(0, fromEarth('mars', DAY), [0, 1, 0], 40);
    const pose = (ms: number) => viewPose(v, ms, () => [0, 0, 0]);
    expect(angle(pose(0).forward, fromEarth('mars', DAY)) / DEG).toBeLessThan(0.001);
    expect(angle(pose(0).forward, pose(100.3 * DAY).forward)).toBeLessThan(1e-6);
    expect(pose(0).up[1]).toBeGreaterThan(0.98);
  });
});

describe('precession', () => {
  const off = (star: string, year: number) => { moving.years = year - 2000; const a = angle(starPos(moving, find(star)), polePointing(year)) / DEG; moving.years = 0; return a; };
  const closest = (star: string, from: number, to: number) => { let best = from; for (let y = from; y <= to; y += 10) if (off(star, y) < off(star, best)) best = y; return best; };
  it('starts at the J2000 pole and circles the pole of Earth\'s orbit', () => {
    expect(angle(polePointing(2000), raDecToWorld(0, 90)) / DEG).toBeLessThan(0.001);
    for (let y = -10000; y <= 15000; y += 1000) {
      // Measured from today's orbit, which itself drifts by a degree or two over this span.
      const tilt = angle(polePointing(y), [0, 1, 0]) / DEG;
      expect(tilt).toBeGreaterThan(21);
      expect(tilt).toBeLessThan(26);
    }
  });
  it('moves at the measured 50.3 arcseconds a year, westward', () => {
    const flat = (y: number): Vec3 => { const p = polePointing(y); return norm([p[0], 0, p[2]]); };
    expect((angle(flat(1950), flat(2050)) / DEG) * 36).toBeCloseTo(50.3, 0);
    expect(cross(flat(1950), flat(2050))[1]).toBeLessThan(0);
  });
  it('agrees with the IAU model used for the real sky', () => {
    for (const y of [1700, 2400]) expect(angle(polePointing(y), spin('earth', Date.UTC(y, 0, 1)).pole) / DEG).toBeLessThan(0.02);
  });
  it('had Thuban on the pole about 2800 BC and brings Polaris closest about 2100', () => {
    expect(Math.abs(closest('Thuban', -4000, -1500) + 2800)).toBeLessThan(80);
    expect(off('Thuban', -2800)).toBeLessThan(0.3);
    expect(Math.abs(closest('Polaris', 1500, 3000) - 2102)).toBeLessThan(25);
    expect(off('Polaris', 2100)).toBeCloseTo(0.46, 1);
  });
  it('brings Vega within about five degrees, but no closer', () => {
    const y = closest('Vega', 10000, 15000);
    expect(y).toBeGreaterThan(13000);
    expect(off('Vega', y)).toBeGreaterThan(3);
    expect(off('Vega', y)).toBeLessThan(6);
  });
  it('moves a spin to a new pole without squashing it', () => {
    const s = repole(spin('earth', 0), polePointing(-2800));
    expect(dot(s.pole, s.prime)).toBeCloseTo(0, 9);
    expect(len(s.prime)).toBeCloseTo(1, 9);
  });
  it('writes years the way calendars do', () => {
    expect([2100, 1, 0, -2599, 950].map(formatYear)).toEqual(['2100', 'AD 1', '1 BC', '2600 BC', 'AD 950']);
  });
});

describe('star drift', () => {
  const at = (n: string, years: number) => { moving.years = years; const p = starPos(moving, find(n)); moving.years = 0; return p; };
  it.each([['Arcturus', 2.28], ['Rigil Kentaurus', 3.7], ['Sirius', 1.34], ['Vega', 0.35], ['Betelgeuse', 0.03]])('%s moves %d arcseconds a year, as measured', (n, pm) => {
    expect((angle(at(n, 0), at(n, 100)) / DEG) * 36).toBeCloseTo(pm, 1);
  });
  it('brings Alpha Centauri to about 3 light-years in some 28,000 years', () => {
    let best = 0;
    for (let y = 0; y < 60000; y += 500) if (len(at('Rigil Kentaurus', y)) < len(at('Rigil Kentaurus', best))) best = y;
    expect(best).toBeGreaterThan(25000);
    expect(best).toBeLessThan(31000);
    expect(len(at('Rigil Kentaurus', best)) * LY_PER_PC).toBeCloseTo(3.1, 0);
  });
  it('has the middle five of the Dipper travelling together, unlike the ends', () => {
    const v = (n: string) => scale(sub(at(n, 1000), at(n, 0)), 977.8); // km/s
    const group = ['Merak', 'Phecda', 'Megrez', 'Alioth', 'Mizar'];
    for (const n of group) expect(len(sub(v(n), v('Alioth')))).toBeLessThan(4);
    for (const n of ['Alkaid', 'Dubhe']) expect(len(sub(v(n), v('Alioth')))).toBeGreaterThan(20);
  });
  it('shifts nothing at zero, and nothing without a velocity', () => {
    expect(at('Vega', 0)).toEqual(starPos(catalog, find('Vega')));
    moving.years = 5e4;
    expect(starPos(moving, moving.count - 1)).toEqual(starPos(catalog, catalog.count - 1));
    expect(starDistPc(moving, 3)).toBeCloseTo(len(starPos(moving, 3)), 9);
    moving.years = 0;
  });
});

describe('light travel time', () => {
  const names = (y: number) => starsAtLightAge(catalog, meta.named, y);
  it('finds Vega at 25 years, Arcturus at 37 and Aldebaran at 65', () => {
    for (const [y, n] of [[25, 'Vega'], [37, 'Arcturus'], [66, 'Aldebaran']] as const) expect(names(y).stars.map((m) => m.star.name)).toContain(n);
  });
  it('lists brightest first, all within the slack', () => {
    const { exact, stars } = names(100);
    expect(exact).toBe(true);
    for (const m of stars) expect(Math.abs(m.ly - 100)).toBeLessThanOrEqual(3);
    expect(stars.map((m) => m.star.index)).toEqual([...stars.map((m) => m.star.index)].sort((a, b) => a - b));
  });
  it('counts a double star once', () => {
    expect(names(39).stars.map((m) => m.star.name)).toContain('Porrima');
    expect(names(39).stars.map((m) => m.star.name)).not.toContain('γ Vir');
  });
  it('says so when no star fits, and offers the nearest', () => {
    const r = starsAtLightAge(catalog, meta.named, 6.5);
    expect(r.exact).toBe(false);
    expect(r.stars).toHaveLength(1);
  });
});
