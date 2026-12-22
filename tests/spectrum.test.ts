import { describe, expect, it } from 'vitest';
import { decode, depth, ELEMENTS, etched, fluxAt, rainbow, stretch } from '../src/core/spectrum';
import { SPECTRA } from '../src/data/spectra';

const d = (star: string, nm: number) => depth(decode(star), nm);
/** Steepness of the light from blue to red. */
const red = (star: string) => fluxAt(decode(star), 680) / fluxAt(decode(star), 420);
describe('starlight', () => {
  it('unpacks every star', () => {
    for (const s of SPECTRA) {
      const f = decode(s.name);
      expect(Math.max(...f), s.name).toBeCloseTo(1, 4);
      expect(Math.min(...f), s.name).toBeGreaterThanOrEqual(0);
    }
  });
  it('runs from blue stars to red ones', () => {
    expect(red('Bellatrix')).toBeLessThan(0.4);
    expect(red('Sun')).toBeGreaterThan(red('Vega'));
    expect(red('Betelgeuse')).toBeGreaterThan(red('Aldebaran'));
  });
  it('has the fingerprints the page describes', () => {
    // Hydrogen is darkest in Vega.
    for (const s of SPECTRA) expect(d('Vega', 486.13)).toBeGreaterThanOrEqual(d(s.name, 486.13));
    // Helium's red line is in the two hottest stars only.
    for (const s of ['Bellatrix', 'Rigel']) expect(d(s, 667.82)).toBeGreaterThan(0.04);
    for (const s of ['Vega', 'Sun', 'Arcturus']) expect(d(s, 667.82)).toBeLessThan(0.02);
    // Calcium: deep in the Sun, absent in hot Bellatrix. Sodium grows toward cool stars.
    expect(d('Sun', 393.37)).toBeGreaterThan(0.35);
    expect(d('Bellatrix', 393.37)).toBeLessThan(0.05);
    expect(d('Proxima Centauri', 589.3)).toBeGreaterThan(d('Sun', 589.3) * 3);
    // Titanium oxide cuts a step at 616 nm in red stars.
    const step = (s: string) => fluxAt(decode(s), 619) / fluxAt(decode(s), 614);
    expect(step('Betelgeuse')).toBeLessThan(0.93);
    expect(step('Sun')).toBeGreaterThan(0.97);
  });
  it('deepens gaps without moving or inventing them', () => {
    const f = decode('Vega');
    expect(etched(f, 486.13) / etched(f, 500)).toBeLessThan(fluxAt(f, 486.13) / fluxAt(f, 500));
    expect(etched(f, 550) / fluxAt(f, 550)).toBeCloseTo(1, 1);
  });
  it('stretches light from things moving away', () => {
    expect(stretch(0)).toBe(1);
    expect(stretch(0.1) * stretch(-0.1)).toBeCloseTo(1, 12);
    // The brightest quasar, 3C 273, has a stretch of 1.158.
    expect(stretch(0.1457)).toBeCloseTo(1.158, 2);
  });
  it('colours the rainbow in order', () => {
    const [r, g, b] = [rainbow(650), rainbow(530), rainbow(460)];
    expect(r[0]).toBeGreaterThan(r[1]);
    expect(g[1]).toBeGreaterThan(g[0]);
    expect(b[2]).toBeGreaterThan(b[1]);
    expect(rainbow(589)[0]).toBeGreaterThan(0.95);
    for (const e of ELEMENTS) for (const nm of e.lines) for (const c of rainbow(nm)) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); }
  });
});
