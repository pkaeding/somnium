/** Splitting starlight. Pure: no drawing. */
import { FROM_NM, SAMPLES, SPECTRA, STEP_NM } from '../data/spectra';
import type { Vec3 } from './vec';

/** What the eye can see, near enough. */
export const SEEN: readonly [number, number] = [380, 700];

export interface Element { id: string; name: string; /** Wavelengths in air, nm. */ lines: readonly number[]; note: string }
export const ELEMENTS: readonly Element[] = [
  { id: 'hydrogen', name: 'Hydrogen', lines: [656.28, 486.13, 434.05, 410.17, 397.01, 388.91], note: 'Darkest in white stars such as Vega. In cooler stars it is still the main ingredient, but too cool to absorb much visible light.' },
  { id: 'helium', name: 'Helium', lines: [667.82, 587.56, 501.57, 492.19, 471.31, 447.15, 402.62, 388.86], note: 'Shows only in stars hotter than about 10,000 °C, such as Bellatrix. It was found in the Sun’s glowing outer layers in 1868, 27 years before anyone found it on Earth.' },
  { id: 'sodium', name: 'Sodium', lines: [588.995, 589.592], note: 'The orange-yellow of old street lamps. Strong in cool stars. In Bellatrix and Rigel, most of it is thin gas floating between them and us.' },
  { id: 'calcium', name: 'Calcium', lines: [393.37, 396.85, 422.67], note: 'The two darkest gaps in sunlight, at the very edge of violet. There is far less calcium than hydrogen: it just absorbs far better at this heat.' },
  { id: 'magnesium', name: 'Magnesium', lines: [516.73, 517.27, 518.36], note: 'Three lines close together in the green. Clear in the Sun and in cooler stars.' },
  { id: 'iron', name: 'Iron', lines: [382.04, 385.99, 404.58, 438.35, 495.76, 526.95, 532.8, 537.15], note: 'Iron has thousands of lines; these are a few strong ones. Clear in the Sun, crowded in cooler stars.' },
  { id: 'titanium', name: 'Titanium oxide', lines: [495.5, 516.7, 544.8, 586.2, 615.9, 665.1], note: 'A molecule. Heat breaks it apart, so it lasts only in the coolest stars, where it cuts wide steps out of the light. The marks show where each step begins.' },
];

const cache = new Map<string, Float32Array>();
export function decode(name: string): Float32Array {
  let f = cache.get(name);
  if (!f) {
    const raw = atob(SPECTRA.find((s) => s.name === name)!.flux);
    f = Float32Array.from({ length: SAMPLES }, (_, i) => (raw.charCodeAt(i * 2) + 256 * raw.charCodeAt(i * 2 + 1)) / 65535);
    cache.set(name, f);
  }
  return f;
}
/** Brightness at a wavelength, zero outside what was measured. */
export function fluxAt(f: Float32Array, nm: number): number {
  const x = (nm - FROM_NM) / STEP_NM;
  if (x < 0 || x > SAMPLES - 1) return 0;
  const i = Math.min(SAMPLES - 2, Math.floor(x));
  return f[i]! + (f[i + 1]! - f[i]!) * (x - i);
}
/** How much longer waves arrive from something moving away at this share of the speed of light. */
export const stretch = (beta: number): number => Math.sqrt((1 + beta) / (1 - beta));
/** Share of the light missing at a line, against either side of it. */
export function depth(f: Float32Array, nm: number): number {
  const side = (fluxAt(f, nm - 3) + fluxAt(f, nm + 3)) / 2;
  return 1 - Math.min(fluxAt(f, nm - 0.5), fluxAt(f, nm), fluxAt(f, nm + 0.5)) / side;
}
/** Brightness with narrow gaps cut deeper, so that they show in a thin strip on a screen. */
export function etched(f: Float32Array, nm: number): number {
  let sum = 0;
  let n = 0;
  for (let k = -6; k <= 6; k++) { const v = fluxAt(f, nm + k); if (v > 0) { sum += v; n++; } }
  const v = fluxAt(f, nm);
  return n ? v * Math.min(1.1, v / (sum / n)) ** 2.5 : 0;
}
/** Colour of pure light of one wavelength, as well as a screen can show it. 0 to 1. */
export function rainbow(nm: number): Vec3 {
  const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (nm - a) / (b - a)));
  const edge = 0.35 + 0.65 * Math.min(ramp(380, 420), 1 - ramp(645, 700));
  const r = nm < 440 ? 0.6 * (1 - ramp(400, 440)) : ramp(510, 580);
  const g = nm < 490 ? ramp(440, 490) : 1 - ramp(580, 645);
  const b = nm < 490 ? 1 : 1 - ramp(490, 510);
  return [r * edge, g * edge, b * edge];
}
