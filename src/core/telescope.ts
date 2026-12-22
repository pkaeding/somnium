/** What instruments do to the view, and when a target is up. Pure: no drawing. */
import { sunAltitude } from './search';
import { bodyFrame, altAz } from './observer';
import { DEG } from './units';
import { sub, type Vec3 } from './vec';

export interface Instrument {
  id: string; label: string;
  /** Times wider things look. */
  power: number;
  /** Width of the front lens or mirror, mm. */
  lens: number;
  /** True width of the patch of sky in view, degrees. */
  field: number;
}
/** Typical examples. The eyepieces have a 52 degree view, the binoculars 65. */
export const INSTRUMENTS: readonly Instrument[] = [
  { id: 'eyes', label: 'Your eyes', power: 1, lens: 7, field: 60 },
  { id: 'binoculars', label: 'Binoculars, 10×50', power: 10, lens: 50, field: 6.5 },
  { id: 'small', label: 'Small telescope, 70×', power: 70, lens: 70, field: 52 / 70 },
  { id: 'big', label: 'Big garden telescope, 200×', power: 200, lens: 200, field: 52 / 200 },
];
export const instrument = (id: string): Instrument => INSTRUMENTS.find((i) => i.id === id)!;
/** Times more light than a dark-adapted eye, 7 mm wide. */
export const lightGain = (i: Instrument): number => (i.lens / 7) ** 2;
/** Faintest star it shows under a dark sky, if the eye alone reaches 6.5. */
export const faintest = (i: Instrument): number => 6.5 + 2.5 * Math.log10(lightGain(i));
/** Camera angle that puts a field of view inside a circle, both measured along the same side of the window. */
export const cameraFov = (field: number, circlePx: number, sidePx: number): number => (2 * Math.atan((Math.tan((field * DEG) / 2) * sidePx) / circlePx)) / DEG;
/** Screen pixels to a degree of your sight, for a typical screen at arm's length (60 cm, 96 dots an inch). */
export const PX_PER_DEGREE = 39.6;
/** How wide something looks through it, in widths of the Moon seen by eye. */
export const moonWidths = (sizeDeg: number, i: Instrument): number => (sizeDeg * i.power) / 0.52;

export interface Best { ms: number; alt: number; az: number }
/** When, in the next day, a target stands highest in a dark sky. Null if it is never 10 degrees up then. */
export function bestTonight(where: (ms: number) => Vec3, lat: number, lon: number, from: number): Best | null {
  let best: Best | null = null;
  for (let t = from; t < from + 86400000; t += 600000) {
    if (sunAltitude('earth', lat, lon, t) > -8) continue;
    const f = bodyFrame('earth', t, lat, lon);
    const p = altAz(f, sub(where(t), f.origin));
    if (p.alt > 10 && (!best || p.alt > best.alt)) best = { ms: t, ...p };
  }
  return best;
}
