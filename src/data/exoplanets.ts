/** Real planetary systems you can stand in. Values from the NASA Exoplanet Archive, rounded. */
export interface ExoPlanet {
  name: string;
  aAu: number;
  periodDays: number;
  /** Earth radii. */
  radius: number;
  color: string;
}
export interface ExoSystem {
  id: string;
  name: string;
  ra: number;
  dec: number;
  distPc: number;
  stars: { name: string; /** Solar radii. */ radius: number; kelvin: number; absMag: number; orbitAu?: number; phase?: number }[];
  binaryPeriodDays?: number;
  planets: ExoPlanet[];
  /** Planet to stand on. */
  home: number;
  /** Close-in planets keep one face to their star, so the star never moves in the sky. */
  locked: boolean;
  dayHours: number;
  sky: [number, number, number];
  blurb: string;
}

export const EXO_SYSTEMS: readonly ExoSystem[] = [
  {
    id: 'proxima', name: 'Proxima Centauri b', ra: 217.4289, dec: -62.6795, distPc: 1.3012,
    stars: [{ name: 'Proxima Centauri', radius: 0.1542, kelvin: 2900, absMag: 15.6 }],
    planets: [{ name: 'Proxima b', aAu: 0.0485, periodDays: 11.186, radius: 1.03, color: '#9a7a68' }],
    home: 0, locked: true, dayHours: 0, sky: [0.5, 0.25, 0.16],
    blurb: 'The nearest known planet beyond the Sun, 4.2 light-years away. Constellations look almost normal, except that Alpha Centauri is brilliant and the Sun has joined Cassiopeia.',
  },
  {
    id: 'trappist1', name: 'TRAPPIST-1 e', ra: 346.6223, dec: -5.0414, distPc: 12.43,
    stars: [{ name: 'TRAPPIST-1', radius: 0.1192, kelvin: 2566, absMag: 18.4 }],
    planets: [
      { name: 'b', aAu: 0.01154, periodDays: 1.5109, radius: 1.116, color: '#b08a70' },
      { name: 'c', aAu: 0.0158, periodDays: 2.4219, radius: 1.097, color: '#c7a27c' },
      { name: 'd', aAu: 0.02227, periodDays: 4.0492, radius: 0.788, color: '#8fa3a8' },
      { name: 'e', aAu: 0.02925, periodDays: 6.101, radius: 0.92, color: '#7f9fc0' },
      { name: 'f', aAu: 0.03849, periodDays: 9.2075, radius: 1.045, color: '#a9bccb' },
      { name: 'g', aAu: 0.04683, periodDays: 12.3524, radius: 1.129, color: '#c8d3da' },
      { name: 'h', aAu: 0.06189, periodDays: 18.7729, radius: 0.755, color: '#dfe6ea' },
    ],
    home: 3, locked: true, dayHours: 0, sky: [0.42, 0.2, 0.14],
    blurb: 'Seven rocky planets packed closer to their star than Mercury is to the Sun. Neighbours look as large as our Moon.',
  },
  {
    id: 'kepler16', name: 'A moon of Kepler-16 b', ra: 289.0757, dec: 51.7574, distPc: 75.1,
    stars: [
      { name: 'Kepler-16 A', radius: 0.6489, kelvin: 4450, absMag: 7.2, orbitAu: 0.0509, phase: 0 },
      { name: 'Kepler-16 B', radius: 0.2262, kelvin: 3311, absMag: 11.5, orbitAu: 0.1734, phase: Math.PI },
    ],
    binaryPeriodDays: 41.079,
    planets: [{ name: 'Kepler-16 b', aAu: 0.7048, periodDays: 228.776, radius: 8.45, color: '#d8c4a0' }],
    home: 0, locked: false, dayHours: 30, sky: [0.45, 0.36, 0.3],
    blurb: 'Two suns, and two sunsets. The planet is a gas giant, so imagine standing on one of its moons.',
  },
  {
    id: 'peg51', name: '51 Pegasi b', ra: 344.3667, dec: 20.7689, distPc: 15.47,
    stars: [{ name: '51 Pegasi', radius: 1.237, kelvin: 5793, absMag: 4.5 }],
    planets: [{ name: '51 Pegasi b', aAu: 0.0527, periodDays: 4.2308, radius: 14, color: '#d49a6a' }],
    home: 0, locked: true, dayHours: 0, sky: [0.5, 0.42, 0.36],
    blurb: 'The first planet found around a Sun-like star, in 1995. Its sun fills an area of sky about 600 times larger than ours.',
  },
  {
    id: 'kepler186', name: 'Kepler-186 f', ra: 298.6526, dec: 43.955, distPc: 177.6,
    stars: [{ name: 'Kepler-186', radius: 0.523, kelvin: 3755, absMag: 8.9 }],
    planets: [{ name: 'Kepler-186 f', aAu: 0.432, periodDays: 129.94, radius: 1.17, color: '#8c9b7a' }],
    home: 0, locked: false, dayHours: 27, sky: [0.34, 0.34, 0.42],
    blurb: 'At 580 light-years our constellations are gone. The Sun is far too faint to see without a telescope.',
  },
];
