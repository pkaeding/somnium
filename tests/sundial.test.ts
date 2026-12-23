import { describe, expect, it } from 'vitest';
import { causes, clockMoment, dial, equation, gap, hhmm, hourLine, hours, pattern, shadow, sunLocal, sunOver, sunTime, zoneMinutes } from '../src/core/sundial';
import { altAz, bodyFrame } from '../src/core/observer';
import { position } from '../src/core/ephemeris';
import { scale } from '../src/core/vec';
import { CITIES } from '../src/data/places';

const at = (m: number, d: number, h = 12) => Date.UTC(2026, m - 1, d, h);
const madrid = CITIES[0]!;
describe('Sun time against clock time', () => {
  it('matches the almanac: 14 minutes slow in February, 16 fast in November, and level four times a year', () => {
    expect(equation(at(2, 11))).toBeCloseTo(-14.2, 0);
    expect(equation(at(5, 14))).toBeCloseTo(3.65, 0);
    expect(equation(at(7, 26))).toBeCloseTo(-6.5, 0);
    expect(equation(at(11, 3))).toBeCloseTo(16.4, 0);
    let n = 0; for (let d = 1; d < 365; d++) if (equation(at(1, d)) * equation(at(1, d + 1)) < 0) n++;
    expect(n).toBe(4);
  });
  it('is the sum of the oval path and the tilt', () => {
    for (let d = 1; d < 365; d += 9) { const c = causes(at(1, d)); expect(Math.abs(c.path + c.tilt - equation(at(1, d)))).toBeLessThan(0.3); }
  });
  it('knows the clocks, summer time included', () => {
    expect([zoneMinutes(at(1, 5), 'Europe/Madrid'), zoneMinutes(at(7, 5), 'Europe/Madrid'), zoneMinutes(at(7, 5), 'Asia/Kolkata')]).toEqual([60, 120, 330]);
    const t = clockMoment(2026, 185, 13.5, 'Europe/Madrid');
    expect(new Date(t).toISOString()).toBe('2026-07-05T11:30:00.000Z');
  });
  it('gives the gap for every city, in summer and winter', () => {
    for (const c of CITIES) for (const ms of [at(1, 5), at(7, 5)]) {
      const g = gap(ms, c), clock = (ms / 36e5 + zoneMinutes(ms, c.tz!) / 60) % 24, d = ((sunTime(ms, c.lon) - clock + 36) % 24) - 12;
      expect(g.total / 60, c.name).toBeCloseTo(d, 5);
    }
    expect(gap(at(7, 26), madrid).total).toBeLessThan(-135); // Madrid in July: well over two hours behind
  });
});
describe('the dial', () => {
  it('puts the Sun where the sky model has it', () => {
    for (const c of CITIES.slice(0, 10)) {
      const ms = at(5, 3, 9), f = bodyFrame('earth', ms, c.lat, c.lon), p = altAz(f, scale(position('earth', ms), -1)), s = sunLocal(c.lat, sunOver(ms).dec, (sunTime(ms, c.lon) - 12) * 15);
      expect(Math.asin(s[2]) * 57.2958, c.name).toBeCloseTo(p.alt, 1);
      expect(((Math.atan2(s[0], s[1]) * 57.2958 + 360) % 360) - p.az, c.name).toBeCloseTo(0, 1);
    }
  });
  it('draws the hour lines of the textbook: tan of the angle is sin latitude times tan of the hour', () => {
    const [, q] = hourLine(dial(40.4), 15)!;
    expect(q[0] / q[1]).toBeCloseTo(Math.sin(40.4 / 57.2958), 3);
    expect(q[0]).toBeGreaterThan(0); // the afternoon shadow points east
  });
  it('has the shadow of the edge on the same line all year, at every latitude', () => {
    for (const c of CITIES) for (const h of [8, 10.5, 12, 16]) for (const dec of [-20, 0, 20]) {
      const d = dial(c.lat), sun = sunLocal(c.lat, dec, (h - 12) * 15), a = shadow(d.from, sun), b = shadow(d.to, sun), line = hourLine(d, h);
      if (!a || !b || !line || sun[2] < 0.06) continue;
      const [p, q] = line, off = (x: readonly number[]) => (q[0] - p[0]) * (x[1]! - p[1]) - (q[1] - p[1]) * (x[0]! - p[0]);
      expect(Math.abs(off(a)) + Math.abs(off(b)), `${c.name} ${h} ${dec}`).toBeLessThan(0.02 * (1 + Math.hypot(...b)));
    }
  });
  it('prints a pattern anywhere but near the equator', () => {
    const s = pattern(40.4, 'Madrid <b>')!;
    expect(s).toContain('A sundial for Madrid b'); expect(s).not.toContain('NaN'); expect(s).toContain('true north');
    expect(pattern(-33.9, 'Sydney')).toContain('true south');
    expect(pattern(-1.3, 'Nairobi')).toBeNull();
    expect(hours(dial(40.4))).toContain(6);
    expect(hhmm(13.999)).toBe('14:00');
  });
});
