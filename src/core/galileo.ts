/** Galileo's nights at the telescope, and the two ways to explain Venus. Pure: no drawing. */
import { moonOffset, position } from './ephemeris';
import { DEG } from './units';
import { cross, dot, len, norm, scale, sub, type Vec3 } from './vec';

export interface Night { ms: number; day: string; /** Little stars he saw to the east and to the west. Null: cloud, or he did not say. */ east: number | null; west: number | null; said: string; then: string }
const jan = (d: number, h: number) => Date.UTC(1610, 0, d, h);
/** Words from Starry Messenger, in Albert van Helden's translation. */
export const NIGHTS: readonly Night[] = [
  { ms: jan(7, 17), day: '7 January', east: 2, west: 1, said: 'I believed them to be among the number of fixed stars', then: 'Three little stars in a line with Jupiter. Odd, but stars are everywhere' },
  { ms: jan(8, 17), day: '8 January', east: 0, west: 3, said: 'how Jupiter could be to the east of all the said fixed stars', then: 'All three are on the other side. Has Jupiter gone the wrong way? (Callisto is there too, far out on the east. He missed it)' },
  { ms: jan(9, 17), day: '9 January', east: null, west: null, said: '', then: 'Cloud. He could only wait. This is what he missed' },
  { ms: jan(10, 17), day: '10 January', east: 2, west: 0, said: 'the observed change was not in Jupiter but in the said stars', then: 'Back on the east again. Jupiter can’t dodge about like that. It is the stars that move' },
  { ms: jan(11, 17), day: '11 January', east: 2, west: 0, said: 'there are three stars wandering around Jupiter like Venus and Mercury around the Sun', then: 'Two on the east, and now they are far apart. So they go round it' },
  { ms: jan(12, 17), day: '12 January', east: 1, west: 1, said: 'a third little star, not at all seen earlier, also began to appear', then: 'Two of them are lost in the glare close to Jupiter. A few hours later one has come clear of it. They move while you watch' },
  { ms: jan(13, 17), day: '13 January', east: 1, west: 3, said: 'for the first time four little stars were seen by me', then: 'There is a fourth' },
  { ms: jan(14, 17), day: '14 January', east: null, west: null, said: '', then: 'Cloud again' },
  { ms: jan(15, 19), day: '15 January', east: null, west: 4, said: 'four stars wandering around Jupiter like the Moon around the Earth', then: 'All four in a row on one side' },
];
export const MOONS = ['io', 'europa', 'ganymede', 'callisto'] as const;
export type MoonId = (typeof MOONS)[number];
/** Arc minutes east of Jupiter's middle, and whether it is hidden by Jupiter, in front of it or in its shadow. */
export function moonsAt(ms: number): { id: MoonId; east: number; lost: boolean }[] {
  const J = position('jupiter', ms), E = position('earth', ms), to = sub(J, E), u = norm(to), east = norm(cross([0, 0.9175, 0.3978], u)); // east from the pole of the sky
  const s = norm(J), R = 71492 / 149597870.7;
  return MOONS.map((id) => {
    const o = moonOffset(id, ms), d = dot(o, u), aside = len(sub(o, scale(u, d))), ds = dot(o, s), shade = ds > 0 && len(sub(o, scale(s, ds))) < R;
    return { id, east: (-dot(o, east) / len(to) / DEG) * 60 * -1, lost: aside < R * 1.05 || shade };
  });
}
/** How many dots a poor glass would show: close pairs run together, and so do those in Jupiter's glare. */
export function dotsSeen(ms: number, blur = 0.45, glare = 0.9): { east: number; west: number } {
  const v = moonsAt(ms).filter((m) => !m.lost && Math.abs(m.east) > glare).map((m) => m.east).sort((a, b) => a - b);
  const kept = v.filter((x, i) => i === 0 || x - v[i - 1]! > blur);
  return { east: kept.filter((x) => x > 0).length, west: kept.filter((x) => x < 0).length };
}
export type Scheme = 'sun' | 'earth';
/** In Ptolemy's scheme Venus looped on a small circle that stayed between us and the Sun. Same direction in our sky, but always nearer than the Sun. */
export const NEARER = 0.57;
/** Venus and the Sun as seen from Earth, AU. */
export function venus(ms: number, scheme: Scheme): { venus: Vec3; sun: Vec3 } {
  const E = position('earth', ms), v = sub(position('venus', ms), E); return { venus: scheme === 'sun' ? v : scale(v, NEARER), sun: scale(E, -1) };
}
/** Share of the disc that is lit. */
export function lit(ms: number, scheme: Scheme): number { const p = venus(ms, scheme), back = norm(scale(p.venus, -1)); return (1 + dot(back, norm(sub(p.sun, p.venus)))) / 2; }
/** Degrees from the Sun, and how wide the disc looks, seconds of arc. */
export function look(ms: number): { from: number; wide: number } { const p = venus(ms, 'sun'); return { from: Math.acos(dot(norm(p.venus), norm(p.sun))) / DEG, wide: ((2 * 6051.8) / 149597870.7 / len(p.venus) / DEG) * 3600 }; }
