/** Whose skies these are. The figures themselves are in public/data/cultures.json. */
export interface Culture {
  id: string; name: string; place: string; lat: number; lon: number;
  /** The figure the first view faces: its English name in the data. */
  face: string;
  /** What the sky was for. */
  use: string;
  /** Where the figures come from, and how sure that is. */
  source: string;
}
export const CULTURES: readonly Culture[] = [
  { id: 'greek', name: 'Ancient Greek, now worldwide', place: 'Athens', lat: 38, lon: 23.7, face: 'Hunter',
    use: 'Heroes, beasts and gods. Ptolemy listed 48 figures in the 100s CE, some of them far older. Europeans later filled the gaps with things such as an air pump and a telescope, and astronomers settled on 88 in 1922',
    source: 'Very well recorded. The joining lines are modern: Ptolemy only listed the stars in each figure' },
  { id: 'chinese', name: 'Chinese', place: 'Xi’an', lat: 34.3, lon: 108.9, face: 'Northern Dipper',
    use: 'An empire in the sky. The emperor sits near the still pole, with walls, officials, kitchens, markets, an army and even a toilet around him. A stone star map from 1247 shows 283 of these small figures',
    source: 'Very well recorded, in star maps and books going back centuries. The far southern figures were added around 1600 from European charts' },
  { id: 'indian', name: 'Indian (Vedic)', place: 'Ujjain', lat: 23.2, lon: 75.8, face: 'Nurses of Kartikeya',
    use: 'Resting places for the Moon. It takes 27.3 days to go round the sky, so it stops at a new nakshatra each night. They set the calendar, and still set festival dates',
    source: 'Well recorded in very old texts, though which faint stars were meant is sometimes argued over' },
  { id: 'hawaiian', name: 'Hawaiian', place: 'Honolulu', lat: 21.3, lon: -157.9, face: 'The Chief’s Fishline',
    use: 'A way to find islands. Four long lines of stars cover the whole sky, so a canoe navigator always has some rising or setting to steer by, with no instruments',
    source: 'A living practice. Nainoa Thompson built these star lines from older Hawaiian figures and from what Mau Piailug of Satawal taught him. The canoe Hōkūleʻa went round the world with them from 2013 to 2017' },
  { id: 'maori', name: 'Māori', place: 'Wellington', lat: -41.3, lon: 174.8, face: 'The Great Boat of Tama Rereti',
    use: 'Canoes and the year. Bright stars marked when to plant and harvest. The Pleiades, called Matariki, bring in the new year when they return to the dawn sky in midwinter',
    source: 'Only partly shown. This set has just six figures, and tribes differ in their stars and stories' },
  { id: 'boorong', name: 'Boorong (Australia)', place: 'Lake Tyrrell', lat: -35.3, lon: 142.8, face: 'Wedge tailed eagle',
    use: 'Animals and their seasons. The mallee fowl, our Lyra, leaves the evening sky around October, just as the real birds lay their eggs',
    source: 'One Boorong family told a settler, William Stanbridge, who published it in 1857. The shapes are a modern scholar’s careful guess, by John Morieson' },
  { id: 'sami', name: 'Sámi', place: 'Jokkmokk', lat: 66.6, lon: 19.8, face: 'Sarva the Elk',
    use: 'One great hunt. A giant elk crosses the sky, chased by skiers, dogs and the hunter Favdna. If his arrow ever hits the Pole Star, which holds up the sky, the world ends',
    source: 'Written down in the 1800s and 1900s, when much was already lost. It blends the stories of several Sámi peoples' },
  { id: 'tukano', name: 'Tukano (Amazon)', place: 'the Tiquié River', lat: 0.2, lon: -69.9, face: 'Jararaca',
    use: 'A river calendar. As each figure sets with the Sun, it tells of coming rain or drought. When the head of Aña, a great pit viper, goes down in November, the river changes, and the fish with it',
    source: 'Recorded between 2005 and 2007 with elders, storytellers and schoolchildren, and still told' },
];

/** Famous patterns to compare. Positions are J2000, in degrees. */
export interface Pattern { id: string; name: string; fov: number; /** [right ascension, declination] of its stars. */ stars: readonly (readonly [number, number])[] }
export const PATTERNS: readonly Pattern[] = [
  { id: 'belt', name: 'Orion’s Belt', fov: 42, stars: [[84.0534, -1.2019], [85.1897, -1.9426], [83.0017, -0.2991]] },
  { id: 'dipper', name: 'The Big Dipper', fov: 55, stars: [[165.932, 61.751], [165.46, 56.3824], [178.4577, 53.6948], [183.8565, 57.0326], [193.5073, 55.9598], [200.9814, 54.9254], [206.8852, 49.3133]] },
  { id: 'pleiades', name: 'The Pleiades', fov: 34, stars: [[56.8712, 24.1051], [57.2906, 24.0534], [56.2189, 24.1133]] },
  { id: 'antares', name: 'Antares', fov: 52, stars: [[247.3519, -26.432]] },
  { id: 'cross', name: 'The Southern Cross', fov: 46, stars: [[186.6496, -63.0991], [187.7915, -57.1132], [191.9303, -59.6888], [183.7863, -58.7489]] },
];
