export type BodyId =
  | 'sun' | 'mercury' | 'venus' | 'earth' | 'moon' | 'mars' | 'phobos' | 'deimos'
  | 'jupiter' | 'io' | 'europa' | 'ganymede' | 'callisto'
  | 'saturn' | 'titan' | 'uranus' | 'neptune' | 'pluto' | 'charon';

export interface BodyInfo {
  id: BodyId;
  name: string;
  kind: 'star' | 'planet' | 'dwarf' | 'moon';
  radiusKm: number;
  parent?: BodyId;
  color: string;
  texture?: string;
  /** Mass parameter in km^3/s^2; used for the orbits of moons. */
  gm: number;
  /** Bond-ish albedo, only used to estimate how bright the body looks. */
  albedo: number;
  blurb: string;
}

const b = (
  id: BodyId, name: string, kind: BodyInfo['kind'], radiusKm: number, gm: number, albedo: number,
  color: string, blurb: string, extra: Partial<BodyInfo> = {},
): BodyInfo => ({ id, name, kind, radiusKm, gm, albedo, color, blurb, ...extra });

export const BODIES: readonly BodyInfo[] = [
  b('sun', 'Sun', 'star', 695700, 1.32712440018e11, 1, '#fff2d6', 'An ordinary yellow-white star. Everything else here is 0.14% of the mass.', { texture: '2k_sun.jpg' }),
  b('mercury', 'Mercury', 'planet', 2439.7, 22031.78, 0.142, '#b5a79a', 'Closest to the Sun, with the most tilted orbit of the eight planets: 7 degrees.', { texture: '2k_mercury.jpg' }),
  b('venus', 'Venus', 'planet', 6051.8, 324858.6, 0.689, '#f0dcae', 'Wrapped in cloud, so it reflects most of its sunlight. The brightest planet in our sky.', { texture: '2k_venus_atmosphere.jpg' }),
  b('earth', 'Earth', 'planet', 6371, 398600.44, 0.434, '#6fa8ff', 'You are here.', { texture: '2k_earth_daymap.jpg' }),
  b('moon', 'Moon', 'moon', 1737.4, 4902.8, 0.12, '#cfcfcf', 'About 30 Earth-widths away. It turns once per orbit, so one face always points here.', { parent: 'earth', texture: '2k_moon.jpg' }),
  b('mars', 'Mars', 'planet', 3389.5, 42828.37, 0.17, '#e07a4a', 'Half as wide as Earth, with a day only 39 minutes longer than ours.', { texture: '2k_mars.jpg' }),
  b('phobos', 'Phobos', 'moon', 11.1, 0.0007, 0.07, '#a08f80', 'Orbits Mars in under 8 hours, faster than Mars turns, so it rises in the west.', { parent: 'mars' }),
  b('deimos', 'Deimos', 'moon', 6.2, 0.0001, 0.07, '#a89a8c', 'A 12 km rock. From Mars it looks like a bright star.', { parent: 'mars' }),
  b('jupiter', 'Jupiter', 'planet', 69911, 126686534, 0.538, '#e3c79f', 'Heavier than all the other planets put together, twice over.', { texture: '2k_jupiter.jpg' }),
  b('io', 'Io', 'moon', 1821.6, 5959.9, 0.63, '#f3e27a', 'The most volcanic place known.', { parent: 'jupiter' }),
  b('europa', 'Europa', 'moon', 1560.8, 3202.7, 0.67, '#e9dcc5', 'An ice shell over a salt-water ocean.', { parent: 'jupiter' }),
  b('ganymede', 'Ganymede', 'moon', 2634.1, 9887.8, 0.43, '#b8a68f', 'The largest moon, bigger than Mercury.', { parent: 'jupiter' }),
  b('callisto', 'Callisto', 'moon', 2410.3, 7179.3, 0.17, '#8d7f70', 'An ancient cratered surface that has barely changed in 4 billion years.', { parent: 'jupiter' }),
  b('saturn', 'Saturn', 'planet', 58232, 37931206, 0.499, '#ecd9a7', 'The rings are 280,000 km across and mostly about 10 metres thick.', { texture: '2k_saturn.jpg' }),
  b('titan', 'Titan', 'moon', 2574.7, 8978.1, 0.22, '#e0a850', 'Thick orange air, with rivers and seas of liquid methane.', { parent: 'saturn' }),
  b('uranus', 'Uranus', 'planet', 25362, 5793951, 0.488, '#a9e0e6', 'Tipped on its side: it rolls around the Sun rather than spinning upright.', { texture: '2k_uranus.jpg' }),
  b('neptune', 'Neptune', 'planet', 24622, 6835100, 0.442, '#5b7bff', 'Found by arithmetic: its pull on Uranus gave it away before anyone saw it.', { texture: '2k_neptune.jpg' }),
  b('pluto', 'Pluto', 'dwarf', 1188.3, 869.6, 0.52, '#d9bfa3', 'Its orbit is tilted 17 degrees, well out of line with the eight planets.'),
  b('charon', 'Charon', 'moon', 606, 105.9, 0.35, '#a7a19b', 'Half as wide as Pluto. The two are locked face to face.', { parent: 'pluto' }),
];

export const BODY: Readonly<Record<BodyId, BodyInfo>> = Object.fromEntries(BODIES.map((x) => [x.id, x])) as Record<BodyId, BodyInfo>;
export const PLANETS: readonly BodyId[] = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const isBodyId = (s: string): s is BodyId => Object.hasOwn(BODY, s);
