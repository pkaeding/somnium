/** Things in order of size, set out in a row. Pure layout: drawing is in render/lineup.ts. */
import { schwarzschildAu } from './blackhole';
import { KM_PER_AU } from './units';
import type { Vec3 } from './vec';
import { BODY, type BodyId } from '../data/bodies';

const SUN_KM = BODY.sun.radiusKm;
export interface LineItem {
  name: string;
  radiusKm: number;
  /** A body borrows its picture from the solar system. */
  look: { body: BodyId } | { kelvin: number } | 'hole';
  text: string;
}
const body = (id: BodyId, text: string): LineItem => ({ name: BODY[id].name, radiusKm: BODY[id].radiusKm, look: { body: id }, text });
const star = (name: string, suns: number, kelvin: number, text: string): LineItem => ({ name, radiusKm: suns * SUN_KM, look: { kelvin }, text });
const hole = (name: string, suns: number, text: string): LineItem => ({ name, radiusKm: schwarzschildAu(suns) * KM_PER_AU, look: 'hole', text });

export const LINEUP: readonly LineItem[] = [
  star('A neutron star', 12 / SUN_KM, 40000, 'What some big stars leave when they explode. Only as wide as a city, but heavier than the Sun: a teaspoonful has the mass of a mountain.'),
  body('pluto', 'Narrower than Australia. The jump from the neutron star is a hundredfold.'),
  body('moon', 'A little over a quarter as wide as Earth, which makes it huge for a moon.'),
  body('mars', 'About half as wide as Earth, with roughly as much ground as all of Earth’s dry land.'),
  star('Sirius B', 0.0084, 25000, 'A white dwarf: the burnt-out core of a star. Smaller than Earth, yet as heavy as the Sun. One day the Sun will look like this.'),
  body('earth', 'Everyone you have ever heard of lived here.'),
  body('neptune', 'An ice giant, nearly four Earths wide.'),
  body('jupiter', 'Eleven Earths wide. Piling on more gas would hardly make it wider, only denser.'),
  star('Proxima Centauri', 0.154, 3000, 'The nearest star to the Sun, and a typical one: most stars are small, dim and red. It is only half as wide again as Jupiter, but over 100 times as heavy.'),
  body('sun', 'An ordinary star, in the middle of the row and small by the standards of what follows. Well over a million Earths would fit inside.'),
  star('Sirius', 1.71, 9900, 'The brightest star in the night sky: hotter, wider and 25 times brighter than the Sun.'),
  star('Pollux', 8.97, 4600, 'An orange giant in Gemini, with a planet of its own. The Sun will pass this size as it ages.'),
  hole('Sagittarius A*', 4.15e6, 'The black hole at the centre of our galaxy. It holds 4 million Suns, yet it would fit inside some of the stars you can see by eye.'),
  star('Arcturus', 25.4, 4290, 'Once a star much like the Sun. This is roughly what happens when the hydrogen in the middle runs out.'),
  star('Rigel', 78, 12000, 'Orion’s blue foot. A young, massive star using up its fuel far faster than the Sun.'),
  star('Betelgeuse', 764, 3600, 'Orion’s red shoulder. In the Sun’s place it would swallow Mars and reach the asteroid belt. It is mostly very thin gas, thinner than air.'),
  star('VY Canis Majoris', 1420, 3490, 'One of the largest stars known. Light needs nearly two hours to cross it.'),
  hole('M87*', 6.5e9, 'The first black hole ever photographed, in a galaxy 55 million light-years away. It holds 6.5 billion Suns, and every star here would vanish inside it.'),
];

/** Where the row starts, AU: high above the solar system, out of everyone's way. */
export const LINEUP_AT: Vec3 = [0, 2500, 0];

/** Distance of each centre along the row, km. Neighbours never touch. */
export const LINEUP_X: readonly number[] = LINEUP.reduce<number[]>((xs, it, i) => {
  const prev = LINEUP[i - 1];
  xs.push(prev ? xs[i - 1]! + prev.radiusKm * 1.35 + it.radiusKm : 0);
  return xs;
}, []);

/** Vertical field of view used for the row, degrees. */
export const LINEUP_FOV = 30;

/** The place along the row whose framing is centred at x km: the reverse of `lineupShot`. */
export function lineupAt(x: number, room: number): number {
  let best = 0;
  let miss = Infinity;
  for (let i = 0; i <= (LINEUP.length - 1) * 100; i++) {
    const s = lineupShot(i / 100, room);
    const d = Math.abs(s.x - x) / s.dist;
    if (d < miss) { miss = d; best = i / 100; }
  }
  return best;
}

/**
 * Framing for a place along the row: whole numbers show one item with the one before it.
 * `room` is the clear width of the window divided by its height.
 */
export function lineupShot(at: number, room: number): { x: number; dist: number } {
  const stop = (i: number) => {
    const r = LINEUP[i]!.radiusKm;
    const left = i ? LINEUP_X[i - 1]! - LINEUP[i - 1]!.radiusKm : -r;
    const right = LINEUP_X[i]! + r;
    const half = Math.max(r / 0.62, (right - left) / 2 / (0.88 * room));
    return { x: (left + right) / 2, dist: half / Math.tan((LINEUP_FOV * Math.PI) / 360) };
  };
  const p = Math.min(LINEUP.length - 1, Math.max(0, at));
  const i = Math.floor(p);
  const a = stop(i);
  if (p === i) return a;
  const b = stop(i + 1);
  const f = p - i;
  const dist = a.dist * (b.dist / a.dist) ** f;
  // Slide in step with the zoom, so the picture grows from one fixed point instead of swinging.
  const w = Math.abs(b.dist / a.dist - 1) < 0.02 ? f : (dist - a.dist) / (b.dist - a.dist);
  return { x: a.x + (b.x - a.x) * w, dist };
}
