/** The sky over the dinosaurs. Pure: no drawing. Times in millions of years ago. */
import { dice } from './made';
import type { Vec3 } from './vec';

export const OLDEST = 250;
/** Once round the galaxy. */
export const LAP = 225;
/** Turn of the Sun about the middle of the galaxy since then, radians. */
export const turnSince = (ago: number): number => (ago / LAP) * 2 * Math.PI;
export interface Era { name: string; from: number; to: number; who: string }
export const ERAS: readonly Era[] = [
  { name: 'the time before dinosaurs', from: 250, to: 233, who: 'Reptiles rule, just after the worst dying-off there has ever been' },
  { name: 'the Triassic', from: 233, to: 201, who: 'The first dinosaurs, most of them small. All the land is one continent' },
  { name: 'the Jurassic', from: 201, to: 145, who: 'Long-necked giants, and the first birds' },
  { name: 'the Cretaceous', from: 145, to: 66, who: 'The first flowers, and at the end Tyrannosaurus' },
  { name: 'the age of mammals', from: 66, to: 0.3, who: 'The big dinosaurs are gone. Their cousins the birds live on' },
  { name: 'today', from: 0.3, to: -1, who: 'Us' },
];
export const eraAt = (ago: number): Era => ERAS.find((e) => ago <= e.from && ago > e.to) ?? ERAS[0]!;
/** Ages, millions of years. Rounded, and most are good to a tenth or so at best. */
export const AGES: readonly { name: string; age: number }[] = [
  { name: 'Rigel', age: 8 }, { name: 'Betelgeuse', age: 10 }, { name: 'Antares', age: 12 }, { name: 'the Pleiades', age: 125 }, { name: 'Sirius', age: 240 }, { name: 'the middle stars of the Big Dipper', age: 400 },
  { name: 'Fomalhaut', age: 440 }, { name: 'Vega', age: 700 }, { name: 'Alpha Centauri', age: 5500 }, { name: 'Aldebaran', age: 6400 }, { name: 'Arcturus', age: 7000 },
];
export interface Made { dir: Vec3; mag: number; warm: number }
/** An invented night of stars, as many of each brightness as we have now. Each stretch of a few million years gets its own, since that is how long it takes for the lot to change. */
export function heavens(ago: number, n = 2600): { list: Made[]; next: number } {
  const step = 5, k = Math.floor(ago / step), d = dice(((Math.imul(k + 3, 2654435761) >>> 0) % 2147483645) + 1); for (let i = 0; i < 5; i++) d();
  const list = Array.from({ length: n }, (_, i): Made => { const z = 2 * d() - 1, a = 2 * Math.PI * d(), r = Math.sqrt(1 - z * z); return { dir: [r * Math.cos(a), z, r * Math.sin(a)], mag: Math.max(-1.4, 5.5 + Math.log10((i + 0.4) / n) / 0.5), warm: d() }; });
  return { list, next: (ago / step) % 1 };
}
/** A long-necked dinosaur in outline, about 1 unit long, feet at 0. */
export const SAUROPOD: readonly (readonly [number, number])[] = [
  [-0.62, 0.05], [-0.5, 0.13], [-0.36, 0.2], [-0.24, 0.27], [-0.1, 0.3], [0.04, 0.3], [0.14, 0.34], [0.22, 0.44], [0.29, 0.57], [0.35, 0.67], [0.4, 0.71], [0.47, 0.7], [0.5, 0.67], [0.44, 0.66], [0.39, 0.64], [0.33, 0.52], [0.27, 0.38], [0.21, 0.26], [0.17, 0.18],
  [0.17, 0.08], [0.175, 0], [0.12, 0], [0.115, 0.1], [0.09, 0.15], [0.06, 0.08], [0.065, 0], [0.015, 0], [0.01, 0.12], [-0.08, 0.13], [-0.1, 0.07], [-0.09, 0], [-0.14, 0], [-0.15, 0.09], [-0.17, 0.12], [-0.2, 0.06], [-0.185, 0], [-0.24, 0], [-0.25, 0.1], [-0.3, 0.16], [-0.42, 0.11], [-0.54, 0.05], [-0.62, 0.05],
];
