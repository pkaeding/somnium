import { schwarzschildAu } from '../core/blackhole';
import type { SpiralLook } from '../core/deepsky';
import { raDecToWorld } from '../core/frames';
import { AU_PER_LY } from '../core/units';
import { scale, type Vec3 } from '../core/vec';
import type { TargetRef } from '../core/view';

export type DeepKind = 'nebula' | 'open cluster' | 'globular cluster' | 'galaxy' | 'black hole';
export interface DeepSky {
  id: string;
  name: string;
  kind: DeepKind;
  /** J2000, degrees. */
  ra: number;
  dec: number;
  distLy: number;
  /** True diameter of the visible object. For a black hole, the event horizon. */
  sizeLy: number;
  /** Total visual magnitude from Earth. 99 means nothing to see. */
  mag: number;
  /** Three-letter constellation. */
  con: string;
  blurb: string;
  /** Position angle, inclination and turn on the sky; see core/deepsky skyFrame. */
  pa?: number;
  incl?: number;
  ccw?: boolean;
  /** Globular clusters: core radius in arcminutes and concentration log10(edge/core), from Harris (1996, 2010 edition). */
  king?: [rcArcmin: number, c: number];
  spiral?: SpiralLook;
  /** Black holes: mass in Suns. */
  suns?: number;
}

const hms = (h: number, m: number, s = 0) => (h + m / 60 + s / 3600) * 15;
const dms = (d: number, m: number, s = 0) => (d < 0 ? -1 : 1) * (Math.abs(d) + m / 60 + s / 3600);
const RS_LY = (suns: number) => (2 * schwarzschildAu(suns)) / AU_PER_LY;

/**
 * Positions: SIMBAD/NED. Distances and sizes: the papers named in docs/CREDITS.md.
 * Galaxy orientations: position angle of the receding side from HI or stellar velocities,
 * and the turn on the sky from the winding of the arms, which trail.
 */
export const DEEP_SKY: readonly DeepSky[] = [
  { id: 'orion', name: 'Orion Nebula', kind: 'nebula', ra: hms(5, 35, 16.8), dec: dms(-5, 23, 15), distLy: 1270, sizeLy: 24, mag: 4, con: 'Ori',
    blurb: 'The nearest big nursery of massive stars, and the middle “star” of Orion’s sword. Four hot young stars at its heart make the gas glow.' },
  { id: 'carina', name: 'Carina Nebula', kind: 'nebula', ra: hms(10, 45, 8.5), dec: dms(-59, 52, 4), distLy: 8500, sizeLy: 300, mag: 1, con: 'Car',
    blurb: 'Far larger and brighter than Orion’s nebula, but well south in the sky. It holds Eta Carinae, a pair of huge stars that flared up in the 1840s to become briefly the second brightest star in the sky.' },
  { id: 'eagle', name: 'Eagle Nebula', kind: 'nebula', ra: hms(18, 18, 45.1), dec: dms(-13, 47, 13), distLy: 5700, sizeLy: 70, mag: 6.4, con: 'Ser',
    blurb: 'Home of the Pillars of Creation: columns of cold gas and dust, light-years long, being worn away by the light of new stars.' },
  { id: 'lagoon', name: 'Lagoon Nebula', kind: 'nebula', ra: hms(18, 3, 37), dec: dms(-24, 23, 12), distLy: 4100, sizeLy: 110, mag: 4.6, con: 'Sgr',
    blurb: 'A star-forming cloud just visible to the naked eye in Sagittarius. A dark lane of dust splits it, which gives it its name.' },
  { id: 'rosette', name: 'Rosette Nebula', kind: 'nebula', ra: hms(6, 33, 45), dec: dms(4, 59, 54), distLy: 5200, sizeLy: 120, mag: 9, con: 'Mon',
    blurb: 'The winds of the young stars in the middle have blown a hole in the cloud they were born from.' },
  { id: 'crab', name: 'Crab Nebula', kind: 'nebula', ra: hms(5, 34, 31.8), dec: dms(22, 1, 3), distLy: 6500, sizeLy: 11, mag: 8.4, con: 'Tau', pa: 125,
    blurb: 'The wreck of a star whose explosion was recorded in China in 1054. In the middle is a neutron star about the size of a city, spinning 30 times a second.' },
  { id: 'ring', name: 'Ring Nebula', kind: 'nebula', ra: hms(18, 53, 35.1), dec: dms(33, 1, 44.9), distLy: 2570, sizeLy: 1.05, mag: 8.8, con: 'Lyr', pa: 60, incl: 12,
    blurb: 'Gas shed by a dying star like the Sun. We happen to look almost straight down its axis, so we see a ring.' },
  { id: 'helix', name: 'Helix Nebula', kind: 'nebula', ra: hms(22, 29, 38.5), dec: dms(-20, 50, 13.6), distLy: 650, sizeLy: 4.7, mag: 7.6, con: 'Aqr', pa: 30, incl: 28,
    blurb: 'One of the nearest shells thrown off by a dying star. The Sun will shed its outer layers too, in about 7 or 8 billion years.' },
  { id: 'veil', name: 'Veil Nebula', kind: 'nebula', ra: hms(20, 45, 38), dec: dms(30, 42, 30), distLy: 2400, sizeLy: 125, mag: 7, con: 'Cyg',
    blurb: 'The shock wave of a star that exploded somewhere between 10,000 and 20,000 years ago, still ploughing outward. It is six Moons wide in our sky, but too faint to see without a telescope.' },
  { id: 'tarantula', name: 'Tarantula Nebula', kind: 'nebula', ra: hms(5, 38, 38), dec: -dms(69, 5, 42), distLy: 163000, sizeLy: 1850, mag: 8, con: 'Dor',
    blurb: 'The most active stellar nursery among the nearby galaxies, inside the Large Magellanic Cloud. At the distance of the Orion Nebula it would be bright enough to cast shadows.' },

  { id: 'pleiades', name: 'Pleiades', kind: 'open cluster', ra: hms(3, 46, 38), dec: dms(24, 10, 41), distLy: 444, sizeLy: 15.5, mag: 1.6, con: 'Tau',
    blurb: 'Over a thousand young stars born together about 100 million years ago. The blue haze is a dust cloud they happen to be passing through, lit by their light.' },
  { id: 'hyades', name: 'Hyades', kind: 'open cluster', ra: hms(4, 27), dec: dms(15, 52), distLy: 153, sizeLy: 14.7, mag: 0.5, con: 'Tau',
    blurb: 'The nearest sizeable star cluster: the V of the Bull’s face. Bright Aldebaran is not a member. It just lies in front, less than half as far away.' },
  { id: 'beehive', name: 'Beehive Cluster', kind: 'open cluster', ra: hms(8, 40.4), dec: dms(19, 59), distLy: 610, sizeLy: 17, mag: 3.7, con: 'Cnc',
    blurb: 'A misty patch to the naked eye, known since ancient times. Galileo’s telescope showed it to be a swarm of stars.' },
  { id: 'double', name: 'Double Cluster', kind: 'open cluster', ra: hms(2, 20.6), dec: dms(57, 8), distLy: 7500, sizeLy: 130, mag: 3.7, con: 'Per',
    blurb: 'Two clusters side by side in space as well as in the sky, both only about 14 million years old, in the next spiral arm out from ours.' },

  { id: 'omega-cen', name: 'Omega Centauri', kind: 'globular cluster', ra: hms(13, 26, 47.24), dec: dms(-47, 28, 46.5), distLy: 17000, sizeLy: 150, mag: 3.7, con: 'Cen', king: [2.37, 1.31],
    blurb: 'The largest globular cluster of the Milky Way, with about 10 million stars. It may be the stripped core of a small galaxy that ours swallowed.' },
  { id: '47-tuc', name: '47 Tucanae', kind: 'globular cluster', ra: hms(0, 24, 5.67), dec: dms(-72, 4, 52.6), distLy: 14700, sizeLy: 130, mag: 4, con: 'Tuc', king: [0.36, 2.07],
    blurb: 'A globular cluster with a very crowded core, next to the Small Magellanic Cloud in our sky but more than ten times closer.' },
  { id: 'm13', name: 'Hercules Cluster', kind: 'globular cluster', ra: hms(16, 41, 41.24), dec: dms(36, 27, 35.5), distLy: 23200, sizeLy: 145, mag: 5.8, con: 'Her', king: [0.62, 1.53],
    blurb: 'Several hundred thousand stars, more than 11 billion years old. In 1974 the Arecibo telescope sent a radio message toward it, which will take over 20,000 years to arrive.' },
  { id: 'm22', name: 'Sagittarius Cluster', kind: 'globular cluster', ra: hms(18, 36, 23.94), dec: dms(-23, 54, 17.1), distLy: 10400, sizeLy: 97, mag: 5.1, con: 'Sgr', king: [1.33, 1.38],
    blurb: 'One of the nearest globular clusters, also called M22, seen against the crowded stars toward the galaxy’s centre.' },

  { id: 'lmc', name: 'Large Magellanic Cloud', kind: 'galaxy', ra: hms(5, 23, 34), dec: -dms(69, 45, 24), distLy: 163000, sizeLy: 32200, mag: 0.4, con: 'Dor', pa: 329, incl: 26, ccw: false,
    blurb: 'A small galaxy near our own. It looks like a torn-off piece of the Milky Way, and from the southern hemisphere it is easy to see on a dark night.' },
  { id: 'smc', name: 'Small Magellanic Cloud', kind: 'galaxy', ra: hms(0, 52, 44.8), dec: -dms(72, 49, 43), distLy: 203700, sizeLy: 18900, mag: 2.3, con: 'Tuc', pa: 45,
    blurb: 'A dwarf galaxy pulled out of shape by the Milky Way and its larger neighbour. In 1908 Henrietta Leavitt used its stars to find the rule that let us measure distances to galaxies.' },
  { id: 'andromeda', name: 'Andromeda Galaxy', kind: 'galaxy', ra: hms(0, 42, 44.3), dec: dms(41, 16, 9), distLy: 2.5e6, sizeLy: 152000, mag: 3.4, con: 'And', pa: 38, incl: 77,
    spiral: { arms: 2, pitch: 9, bulge: 0.1, bulgeLum: 1.5, scale: 0.26, ring: 0.44, ragged: 0.45 },
    blurb: 'The nearest large galaxy, and for most people the farthest thing they can see with the naked eye. The light arriving tonight left 2.5 million years ago, before there were modern humans.' },
  { id: 'triangulum', name: 'Triangulum Galaxy', kind: 'galaxy', ra: hms(1, 33, 50), dec: dms(30, 39, 36.7), distLy: 2.73e6, sizeLy: 61100, mag: 5.7, con: 'Tri', pa: 202, incl: 54, ccw: false,
    spiral: { arms: 2, pitch: 30, bulge: 0.03, bulgeLum: 0.7, scale: 0.28, ring: 0, ragged: 1 },
    blurb: 'The third largest member of our local group of galaxies, after Andromeda and the Milky Way. It takes a very dark sky and good eyes to see it unaided.' },
  { id: 'm81', name: 'Bode’s Galaxy', kind: 'galaxy', ra: hms(9, 55, 33.2), dec: dms(69, 3, 55), distLy: 1.2e7, sizeLy: 96000, mag: 6.9, con: 'UMa', pa: 330, incl: 59,
    spiral: { arms: 2, pitch: 15, bulge: 0.13, bulgeLum: 1.4, scale: 0.27, ring: 0, ragged: 0.35 },
    blurb: 'A grand spiral 12 million light-years away, a favourite of small telescopes. Also called M81.' },
  { id: 'whirlpool', name: 'Whirlpool Galaxy', kind: 'galaxy', ra: hms(13, 29, 52.7), dec: dms(47, 11, 43), distLy: 2.8e7, sizeLy: 91000, mag: 8.4, con: 'CVn', pa: 172, incl: 22,
    spiral: { arms: 2, pitch: 20, bulge: 0.07, bulgeLum: 1, scale: 0.3, ring: 0, ragged: 0.15 },
    blurb: 'Seen almost face-on, with a smaller galaxy tugging at one arm. In 1845 it became the first galaxy whose spiral shape was noticed.' },

  { id: 'sgr-a', name: 'Sagittarius A*', kind: 'black hole', ra: hms(17, 45, 40.04), dec: dms(-29, 0, 28.1), distLy: 26700, sizeLy: RS_LY(4.15e6), mag: 99, con: 'Sgr', suns: 4.15e6,
    blurb: 'The black hole at the middle of our galaxy: 4 million Suns in a space that would fit inside the orbit of Mercury. The dark disc is its shadow. Light passing close by is bent so far that you see the back of the glowing disc over the top.' },
  { id: 'cyg-x1', name: 'Cygnus X-1', kind: 'black hole', ra: hms(19, 58, 21.68), dec: dms(35, 12, 5.8), distLy: 7240, sizeLy: RS_LY(21.2), mag: 99, con: 'Cyg', suns: 21.2, pa: 0, incl: 27.5,
    blurb: 'The first black hole that most astronomers came to accept. It is 21 times the mass of the Sun, and circles a blue supergiant star every 5.6 days, feeding on its wind.' },
];

export const deepPos = new Map<string, Vec3>(DEEP_SKY.map((o) => [o.id, scale(raDecToWorld(o.ra, o.dec), o.distLy * AU_PER_LY)]));
export const DEEP = (id: string): DeepSky => {
  const o = DEEP_SKY.find((x) => x.id === id);
  if (!o) throw new Error(`unknown object ${id}`);
  return o;
};

const NOTE: Record<DeepKind, string> = {
  nebula: 'The position, size and brightness are real; the fine structure is illustrative. Close up, the colours are those of a long exposure: to the eye it would be a grey glow.',
  galaxy: 'The position, size, tilt and brightness are real; the fine structure is illustrative. Close up, it is shown as in a long exposure.',
  'globular cluster': 'The position, size and crowding are real; the individual stars are illustrative.',
  'open cluster': 'The bright stars are at their measured places.',
  'black hole': 'The bending of light is calculated. The glowing disc is illustrative.',
};
const NOTES: Record<string, string> = {
  double: 'The position and size are real; the individual stars are illustrative.',
  'sgr-a': 'The bending of light is calculated. The glowing disc is illustrative: the real one is hotter, thinner and much dimmer, and its gas laps the hole in about half an hour, not seconds.',
};

/** How close to stop, in light-years, when it is not simply a few times the size. */
const STOP: Record<string, number> = { 'cyg-x1': 0.9 / AU_PER_LY, 'omega-cen': 130, '47-tuc': 90, m13: 100, m22: 90, pleiades: 26, hyades: 34, beehive: 34 };

/** Somewhere to fly to. Arrives from our side, so it looks as it does in photographs. */
export function deepTarget(o: DeepSky): Extract<TargetRef, { kind: 'point' }> {
  const pos = deepPos.get(o.id)!;
  const out = scale(pos, -1 / (o.distLy * AU_PER_LY));
  const r = (o.sizeLy / 2) * AU_PER_LY;
  const hole = o.kind === 'black hole';
  return {
    kind: 'point', name: o.name, pos, min: hole ? r * 5 : r * 0.03, note: `${o.blurb} ${NOTES[o.id] ?? NOTE[o.kind]}`,
    arrive: { dist: STOP[o.id] ? STOP[o.id]! * AU_PER_LY : r * (hole ? 24 : 2.6), yaw: Math.atan2(-out[2], out[0]), pitch: Math.asin(out[1]) },
  };
}
