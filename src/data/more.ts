/**
 * For each question: its proper names and technical words, and where to read on.
 * A word is "Term: meaning". A link is a Wikipedia article's title, or "Label = address".
 * `npm run links` checks that every address still answers.
 */
interface Raw { words: string[]; links: string[] }
const NASA = 'https://science.nasa.gov';
export const RAW: Readonly<Record<string, Raw>> = {
  // ---- The solar system ----
  'solar-system': {
    words: ['Astronomical unit (AU): the average distance from the Earth to the Sun, about 150 million km. Astronomers measure the solar system in it.', 'Terrestrial planets: the four small rocky ones, Mercury, Venus, Earth and Mars.', 'Gas giants and ice giants: Jupiter and Saturn are mostly hydrogen and helium. Uranus and Neptune hold more water, ammonia and methane, and are called ice giants.', 'Asteroid belt: the wide, nearly empty band of rocks between Mars and Jupiter.', 'Kuiper belt: the ring of icy worlds beyond Neptune, Pluto among them.'],
    links: ['Solar System', 'Astronomical unit', `NASA: the solar system = ${NASA}/solar-system/`],
  },
  'orbital-planes': {
    words: ['Orbital plane: the flat sheet that an orbit lies in. Each planet has its own.', 'Ecliptic: the plane of the Earth’s orbit. Seen from Earth, it is the Sun’s yearly path among the stars.', 'Inclination: the angle by which an orbital plane is tilted, usually measured from the ecliptic. Mercury’s, at 7 degrees, is the largest of the eight planets.', 'Invariable plane: the solar system’s true average plane, found by adding up the motion of everything in it. The planets’ own planes slowly wobble as they tug on one another, but this one stays put. Jupiter counts for most of it, and Earth’s orbit is tilted about 1.6 degrees from it.', 'Protoplanetary disc: the spinning disc of gas and dust that the planets grew in, and the reason why their orbits are so flat.'],
    links: ['Orbital plane', 'Invariable plane', 'Ecliptic', 'Orbital inclination'],
  },
  sizes: {
    words: ['Red supergiant: a heavy star near the end of its life, swollen to hundreds of times the width of the Sun. Betelgeuse is one.', 'White dwarf: the small, hot core that a star like the Sun leaves behind.', 'Event horizon: the edge of a black hole, from which nothing returns. Its width is what “the size of a black hole” means.', 'Supermassive black hole: one with millions or billions of times the Sun’s weight, as found in the middles of galaxies.'],
    links: ['List of largest stars', 'Betelgeuse', 'Supermassive black hole', `NASA: stars = ${NASA}/universe/stars/`],
  },
  'light-year': {
    words: ['Light-year: the distance that light covers in a year, about 9.5 trillion km. It is a length, not a time.', 'Speed of light: 299,792 km a second in empty space. Nothing can go faster.', 'Proxima Centauri: the nearest star after the Sun, 4.2 light-years away. It circles the brighter pair called Alpha Centauri.', 'Parsec: the unit that astronomers prefer, equal to 3.26 light-years.', 'Scale model: a copy with every length shrunk by the same amount.'],
    links: ['Light-year', 'Proxima Centauri', 'Solar System model', 'NASA: Voyager 1 nears one light-day = https://www.jpl.nasa.gov/news/nasas-voyager-1-makes-history-reaching-one-light-day-from-earth/'],
  },
  retrograde: {
    words: ['Retrograde motion: a planet’s apparent slide backwards, to the west, among the stars. Its usual eastward drift is called prograde, or direct.', 'Opposition: when an outer planet is opposite the Sun in our sky. It is then closest, brightest and in the middle of its backward run.', 'Epicycle: a small circle riding on a bigger one. Greek astronomers used them to explain the loops with the Earth at the centre.', 'Heliocentric: with the Sun in the middle. Copernicus showed in 1543 that this explains the loops at a stroke.'],
    links: ['Apparent retrograde motion', 'Opposition (astronomy)', 'Deferent and epicycle', 'Copernican heliocentrism'],
  },
  comets: {
    words: ['Nucleus: the solid lump of ice, dust and rock, usually a few kilometres wide.', 'Coma: the hazy cloud of gas and dust that grows round the nucleus near the Sun.', 'Ion tail: the straight blue tail of electrically charged gas, also called the gas tail or plasma tail.', 'Dust tail: the curved yellowish one.', 'Perihelion: the point of an orbit nearest to the Sun. The farthest point is the aphelion.', 'Oort cloud: a vast shell of icy bodies, far beyond the planets, where comets with very long orbits are thought to come from.'],
    links: ['Comet', 'Comet tail', 'Oort cloud', `NASA: comets = ${NASA}/solar-system/comets/`],
  },
  'where-planets-came-from': {
    words: ['Solar nebula: the cloud of gas and dust that became the Sun and its planets.', 'Protoplanetary disc: the flat spinning disc round a young star, where planets grow.', 'Accretion: growing by collecting more and more pieces.', 'Planetesimal: a building block of planets, a kilometre or more across.', 'Frost line: the distance from the Sun beyond which it was cold enough for water to freeze. Giant planets began outside it.'],
    links: ['Formation and evolution of the Solar System', 'Nebular hypothesis', 'Protoplanetary disk', 'HL Tauri'],
  },
  'where-the-solar-system-ends': {
    words: ['Kuiper belt: the ring of icy worlds beyond Neptune, named after Gerard Kuiper.', 'Heliosphere: the bubble blown by the Sun’s wind.', 'Heliopause: its edge, where the gas between the stars takes over.', 'Oort cloud: the far shell of icy lumps, named after Jan Oort.', 'Trans-Neptunian object: anything that goes round the Sun beyond Neptune.', 'Hill sphere: the space in which one body’s pull can hold on to things, against its neighbours.'],
    links: ['Oort cloud', 'Kuiper belt', 'Heliosphere', 'Sedna (dwarf planet)', 'NASA: where is Voyager now? = https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/'],
  },
  'is-pluto-a-planet': {
    words: ['Dwarf planet: a round world that circles the Sun but has not cleared its path. Pluto, Eris, Ceres, Haumea and Makemake are the official five.', 'International Astronomical Union (IAU): the body of astronomers that voted on the meaning of “planet” in 2006.', 'Hydrostatic equilibrium: being heavy enough for gravity to pull you round.', 'Clearing the neighbourhood: having swept up, thrown out or taken control of everything else near your orbit.', 'Trans-Neptunian object: anything that circles the Sun beyond Neptune.'],
    links: ['IAU definition of planet', 'Dwarf planet', 'Eris (dwarf planet)', 'Ceres (dwarf planet)', `NASA: Pluto = ${NASA}/dwarf-planets/pluto/`],
  },
  'uranus-on-its-side': {
    words: ['Axial tilt, or obliquity: the angle between a planet’s spin axis and upright. Earth’s is 23.4 degrees, and Uranus’s is 98.', 'Ice giant: a planet like Uranus or Neptune, made largely of hot, squeezed water, ammonia and methane.', 'Solstice: when a pole leans most directly at the Sun. On Uranus that pole is then almost under the Sun.', 'Giant impact: a crash between two worlds, the leading idea for what tipped it over.'],
    links: ['Uranus', 'Axial tilt', 'Rings of Uranus', `NASA: Uranus = ${NASA}/uranus/`],
  },
  'when-planets-meet': {
    words: ['Conjunction: when two bodies in the sky appear close together.', 'Great conjunction: a meeting of Jupiter and Saturn, once in about 20 years.', 'Triple conjunction: three meetings of the same two planets within months, because the Earth is overtaking them.', 'Arcminute: a sixtieth of a degree. The Moon is about 31 arcminutes wide, and in 2020 the two planets came within 6.', 'Magi: the “wise men” of the story, who were probably astronomers and astrologers.'],
    links: ['Great conjunction', 'Star of Bethlehem', 'Johannes Kepler'],
  },
  'why-leap-years': {
    words: ['Tropical year: the time from one spring equinox to the next, on average: 365 days, 5 hours, 48 minutes and 45 seconds.', 'Julian calendar: Julius Caesar’s, with a leap year every fourth year without exception.', 'Gregorian calendar: today’s, brought in by Pope Gregory XIII in 1582. It drops three leap days in every 400 years.', 'Equinox: the moment, twice a year, when the Sun crosses the equator, and day and night are about equal.'],
    links: ['Gregorian calendar', 'Tropical year', 'Leap year', 'Julian calendar'],
  },
  // ---- Other worlds ----
  'mercurys-backwards-sun': {
    words: ['Spin-orbit resonance: when a world’s spin and its lap keep step in whole numbers. Mercury’s is 3:2, three turns for two laps.', 'Solar day: from one noon to the next. On Mercury it lasts 176 Earth days.', 'Sidereal day: one full turn against the stars. On Mercury that takes 58.6 Earth days.', 'Perihelion: the point of an orbit closest to the Sun, where a planet moves fastest.', 'Eccentricity: how far an orbit is from a circle. Mercury’s, 0.21, is the largest of the eight planets.'],
    links: ['Mercury (planet)', 'Orbital resonance', 'Orbital eccentricity', `NASA: Mercury = ${NASA}/mercury/`],
  },
  'saturns-rings': {
    words: ['Roche limit: the distance within which a planet’s pull tears a loose moon apart. Saturn’s main rings lie inside it.', 'Tidal force: the difference in pull between one side of a body and the other.', 'Cassini Division: the widest dark gap, found by Giovanni Cassini in 1675.', 'A, B and C rings: the main rings, named in order of discovery and not from the inside out.', 'Shepherd moon: a small moon whose pull keeps the edge of a ring sharp.'],
    links: ['Rings of Saturn', 'Roche limit', `NASA: Saturn = ${NASA}/saturn/`],
  },
  'jupiters-storms': {
    words: ['Great Red Spot: the giant storm in Jupiter’s southern half.', 'Anticyclone: a storm that turns round high pressure. In a planet’s southern half it turns anticlockwise.', 'Zones and belts: Jupiter’s pale bands and dark bands. Winds run opposite ways at their edges.', 'Jet stream: a narrow, fast river of wind.', 'Juno: the NASA craft that has circled Jupiter since 2016.'],
    links: ['Great Red Spot', 'Atmosphere of Jupiter', `NASA: Jupiter = ${NASA}/jupiter/`],
  },
  'why-venus-is-so-hot': {
    words: ['Greenhouse effect: the warming of a planet by gases that let sunlight in but hold back heat.', 'Infrared: the “heat light” that warm things give off. Our eyes can’t see it.', 'Carbon dioxide (CO₂): the gas that makes up 96% of the air on Venus.', 'Runaway greenhouse: when warming boils off a planet’s seas, and the steam warms it further. It probably happened on Venus long ago.', 'Albedo: the share of light that a world reflects. Venus’s clouds send back about three quarters.'],
    links: ['Atmosphere of Venus', 'Greenhouse effect', 'Runaway greenhouse effect', `NASA: Venus = ${NASA}/venus/`],
  },
  'where-water-stays-wet': {
    words: ['Habitable zone: the belt round a star where a planet with the right air could have liquid water. Goldilocks zone is its nickname.', 'Red dwarf: a small, dim, cool star, the commonest kind.', 'TRAPPIST-1: a red dwarf 40 light-years away with seven rocky planets, several of them in its habitable zone.', 'Luminosity: how much light a star gives off in all.', 'Exoplanet: a planet of another star.'],
    links: ['Habitable zone', 'TRAPPIST-1', `NASA: exoplanets = ${NASA}/exoplanets/`],
  },
  'landing-on-titan': {
    words: ['Terminal velocity: the steady speed at which the drag of the air balances your weight, so that you stop speeding up.', 'Methane: natural gas. On Titan it is cold enough to rain and fill seas.', 'Kraken Mare: Titan’s largest sea.', 'Huygens: the European probe that landed on Titan on 14 January 2005, after riding there with Cassini.', 'Dragonfly: NASA’s nuclear-powered helicopter for Titan, planned to launch in 2028.'],
    links: ['Titan (moon)', 'Huygens (spacecraft)', 'Dragonfly (Titan space probe)', `NASA: Titan = ${NASA}/saturn/moons/titan/`],
  },
  'ocean-moons': {
    words: ['Tidal heating: heat made inside a moon as its planet’s pull squeezes it again and again.', 'Tiger stripes: the four long warm cracks near the south pole of Enceladus.', 'Plume: the spray of water and ice that shoots out of them.', 'Hydrothermal vent: a hot spring on a sea floor. On Earth, whole communities live round them without sunlight.', 'Europa Clipper: NASA’s craft on its way to Jupiter. Europe’s Juice is heading there too.'],
    links: ['Ocean world', 'Europa (moon)', 'Enceladus', `NASA: Europa Clipper = ${NASA}/mission/europa-clipper/`, 'JPL: a dive through the plume of Enceladus = https://www.jpl.nasa.gov/news/deepest-ever-dive-through-enceladus-plume-completed/'],
  },
  'why-io-erupts': {
    words: ['Laplace resonance: the 4:2:1 rhythm of Io, Europa and Ganymede, which keeps Io’s path oval.', 'Tidal heating: the warmth made by Jupiter’s squeezing.', 'Orbital eccentricity: how far a path is from a perfect circle.', 'Loki Patera: Io’s largest volcano, a lake of lava some 200 km across.', 'Galilean moons: Io, Europa, Ganymede and Callisto, the four that Galileo saw in 1610.'],
    links: ['Io (moon)', 'Volcanism on Io', 'Tidal heating', `NASA: Io = ${NASA}/jupiter/jupiter-moons/io/`],
  },
  'mars-seas': {
    words: ['Oceanus Borealis: Latin for “northern ocean”, the name given to the lost sea.', 'Deuteronilus shoreline: the edge of the more likely sea, traced from photographs.', 'Martian dichotomy: the split of Mars into low, smooth north and high, cratered south.', 'Hellas Planitia: a crater 2,300 km wide in the south, with the lowest ground on Mars.', 'Atmospheric escape: the slow loss of a planet’s air into space.', 'Heavy water: water with heavier hydrogen in it. It escapes less easily, so the share that is left shows how much has gone.'],
    links: ['Mars ocean hypothesis', 'Water on Mars', 'Martian dichotomy', 'NASA: more water than the Arctic Ocean = https://www.nasa.gov/news-release/nasa-research-suggests-mars-once-had-more-water-than-earths-arctic-ocean/', 'Berkeley: ancient beaches on Mars = https://news.berkeley.edu/2025/02/24/ancient-beaches-testify-to-long-ago-ocean-on-mars/'],
  },
  'round-worlds': {
    words: ['Hydrostatic equilibrium: the state of a world whose own weight has pulled it into a ball.', 'Potato radius: the size, about 200 to 300 km, at which lumpy bodies start to become round.', 'Oblate: slightly squashed, like a ball that bulges at its middle because it spins.', 'Equatorial bulge: that extra girth. The Earth’s makes it 43 km wider than it is tall.', 'Olympus Mons: the volcano on Mars that is the tallest on any planet, about 22 km high.'],
    links: ['Hydrostatic equilibrium', 'Equatorial bulge', 'Olympus Mons', 'Lineweaver and Norman: The Potato Radius = https://arxiv.org/abs/1004.1091'],
  },
  'sky-mars': {
    words: ['Morning star, evening star: a planet closer to the Sun than you are, seen just before sunrise or just after sunset. From Mars, that is Earth.', 'Celestial pole: the point in the sky that everything turns round. On Mars it lies near Deneb, not Polaris.', 'Phobos and Deimos: the two small moons of Mars, named after Fear and Dread.', 'Sol: a Martian day, 24 hours and 40 minutes long.'],
    links: ['Astronomy on Mars', 'Extraterrestrial sky', `NASA: Mars = ${NASA}/mars/`],
  },
  'sky-pluto': {
    words: ['Tidal locking: when a body always shows the same face to its partner. Pluto and Charon are both locked.', 'Charon: Pluto’s largest moon, half as wide as Pluto itself.', 'Barycentre: the balance point that two bodies circle. For Pluto and Charon it lies in the open space between them.', 'New Horizons: the craft that flew past Pluto in July 2015.', 'Kuiper belt: the crowd of icy worlds that Pluto belongs to.'],
    links: ['Pluto', 'Charon (moon)', 'New Horizons', `NASA: Pluto = ${NASA}/dwarf-planets/pluto/`],
  },
  // ---- Sun, Moon and Earth ----
  'sun-now': {
    words: ['Solar cycle: the Sun’s rise and fall in activity, about every 11 years. We are in cycle 25.', 'Solar maximum and solar minimum: the top and bottom of the cycle.', 'Sunspot: a darker, cooler patch where strong magnetism holds back heat.', 'Photosphere: the layer of the Sun that we see. Above it lie the chromosphere and the corona.', 'Corona: the thin, million-degree outer air of the Sun, visible to the eye only in a total eclipse.'],
    links: ['Solar cycle', 'Sunspot', 'SILSO: the latest sunspot numbers = https://www.sidc.be/SILSO/', `NASA: the Sun = ${NASA}/sun/`],
  },
  'solar-eclipse': {
    words: ['Umbra: the dark inner cone of the shadow. Inside it the Sun is wholly hidden.', 'Penumbra: the wide outer shadow, where only part of the Sun is hidden.', 'Path of totality: the narrow track that the umbra draws across the Earth.', 'Annular eclipse: when the Moon is a little too far away to cover the Sun, and leaves a bright ring.', 'Node: one of the two points where the Moon’s tilted path crosses the ecliptic. Eclipses happen only near them.', 'Syzygy: three bodies in a line.'],
    links: ['Solar eclipse', 'Umbra, penumbra and antumbra', 'Lunar node', `NASA: eclipses = ${NASA}/eclipses/`],
  },
  'lunar-eclipse': {
    words: ['Umbra: the Earth’s full shadow. The Moon turns red inside it.', 'Penumbra: the paler outer shadow, which barely dims the Moon.', 'Totality: the time when the whole Moon is in the umbra, up to about 1 hour 45 minutes.', 'Blood moon: the popular name for the red eclipsed Moon.', 'Refraction: the bending of light, here by the Earth’s air, that sends red sunlight into the shadow.'],
    links: ['Lunar eclipse', 'Earth’s shadow = https://en.wikipedia.org/wiki/Earth%27s_shadow', `NASA: lunar eclipses = ${NASA}/moon/eclipses/`],
  },
  'moon-phases': {
    words: ['Waxing and waning: growing and shrinking.', 'Crescent and gibbous: less than half lit, and more than half lit.', 'First quarter and last quarter: the two half moons. The name counts quarters of the month, not of the disc.', 'Terminator: the line between day and night on the Moon.', 'Synodic month: from one new moon to the next, 29.5 days.', 'Earthshine: sunlight bounced off the Earth, which faintly lights the dark part of a thin crescent.'],
    links: ['Lunar phase', 'Lunar month', 'Earthlight', `NASA: Moon phases = ${NASA}/moon/moon-phases/`],
  },
  'moon-face': {
    words: ['Tidal locking, or synchronous rotation: turning exactly once per lap, so that one face always looks inward.', 'Libration: the Moon’s slow apparent rocking, which lets us see 59% of it.', 'Near side and far side: the face that we see, and the one that we don’t. “Dark side” is wrong, since both have day and night.', 'Maria: the dark plains of old lava. One is a mare, Latin for sea.'],
    links: ['Tidal locking', 'Libration', 'Far side of the Moon', `NASA: tidal locking = ${NASA}/moon/tidal-locking/`],
  },
  'big-moon': {
    words: ['Moon illusion: the name of this trick of the mind. People have written about it since ancient times.', 'Ponzo illusion: a similar trick, where the farther of two equal lines looks longer.', 'Angular size: how wide a thing looks, as an angle. The Moon’s is about half a degree.', 'Rayleigh scattering: the way that air scatters blue light more than red, which makes the low Moon orange.', 'Supermoon: a full moon near its closest point, up to 14% wider than the smallest full moon.'],
    links: ['Moon illusion', 'Ponzo illusion', 'Supermoon', `NASA: the Moon illusion = ${NASA}/solar-system/moon/the-moon-illusion-why-does-the-moon-look-so-big-sometimes/`],
  },
  dream: {
    words: ['Somnium: Latin for “The Dream”. Kepler’s story, published in 1634 after his death, is often called the first science fiction.', 'Levania: Kepler’s name for the Moon.', 'Volva: his Moon people’s name for the Earth, “the one that turns”.', 'Subvolva and Privolva: his names for the Moon’s near and far sides: under Volva, and deprived of Volva.', 'Earthrise: the famous photograph taken from Apollo 8 in 1968. The Earth seemed to rise only because the craft was moving.'],
    links: ['Somnium (novel)', 'Johannes Kepler', 'Earthrise', 'Extraterrestrial sky'],
  },
  'moon-origin': {
    words: ['Giant-impact hypothesis: the idea that the Moon was made from the wreckage of a crash.', 'Theia: the lost world that hit the Earth. In Greek myth, Theia was the mother of the Moon goddess Selene.', 'Magma ocean: the deep sea of melted rock that once covered the young Moon.', 'Isotopes: versions of the same element with different weights. Their mix is a fingerprint, and the Moon’s nearly matches the Earth’s.', 'Angular momentum: the amount of spin in a system. It can be passed on, but not lost.'],
    links: ['Giant-impact hypothesis', 'Theia (hypothetical planet)', 'Lunar magma ocean', 'Canup and Asphaug, 2001 = https://www.nature.com/articles/35089010'],
  },
  tides: {
    words: ['Tidal force: the difference in the Moon’s pull between the near and far sides of the Earth.', 'Spring tide: the largest tides, at new and full moon. The name has nothing to do with the season.', 'Neap tide: the smallest tides, at the quarters.', 'Tidal range: the height between low and high water.', 'Slack water: the short pause when the tide turns.'],
    links: ['Tide', 'Tidal force', 'Bay of Fundy', 'NOAA: tides and water levels = https://oceanservice.noaa.gov/education/tutorial_tides/'],
  },
  'day-length': {
    words: ['Tidal braking, or tidal acceleration: the Moon’s drag on the Earth’s spin, which also pushes the Moon outward.', 'Sidereal day: one full turn against the stars, 23 hours 56 minutes.', 'Solar day: from noon to noon, 24 hours on average.', 'Leap second: a second added now and then to keep clocks in step with the slowing Earth.', 'Growth rings: fine layers in corals and shells, one for each day.'],
    links: ['Tidal acceleration', 'Sidereal time', 'Leap second', 'Eos: a day used to be 17 hours = https://eos.org/articles/a-day-in-the-life-used-to-be-17-hours'],
  },
  sundial: {
    words: ['Gnomon: the part of a sundial that casts the shadow.', 'Equation of time: the gap between sundial time and clock time, up to 16 minutes.', 'Analemma: the figure of eight that the Sun draws if you mark it at the same clock time all year.', 'Mean solar time: the tidy average that clocks are based on.', 'Solar noon: the moment when the Sun is highest.'],
    links: ['Sundial', 'Equation of time', 'Analemma'],
  },
  seasons: {
    words: ['Axial tilt, or obliquity: the lean of the Earth’s spin axis, 23.4 degrees.', 'Solstice: the longest or shortest day, in June and December.', 'Equinox: when day and night are about equal, in March and September.', 'Tropics: the lines at 23.4 degrees north and south, Cancer and Capricorn. Only between them can the Sun be straight overhead.', 'Polar circles: at 66.6 degrees. Beyond them there is at least one day a year when the Sun doesn’t set.'],
    links: ['Season', 'Solstice', 'Equinox', 'Axial tilt'],
  },
  // ---- The night sky ----
  'night-sky': {
    words: ['Celestial sphere: the imagined globe of stars round the Earth.', 'Celestial pole: the point above the Earth’s axis that the sky seems to turn round.', 'Diurnal motion: the daily wheeling of the sky.', 'Circumpolar: never setting, as with the stars near the pole.', 'Sidereal day: the time for one turn of the sky, 23 hours 56 minutes.', 'Meridian: the line from north to south over your head. A star is highest when it crosses it.'],
    links: ['Diurnal motion', 'Celestial sphere', 'Circumpolar star'],
  },
  birthday: {
    words: ['Twilight: the time between sunset and full dark. Astronomers count it as over when the Sun is 18 degrees below the horizon.', 'Light-year: how far light goes in a year. It is why a star as many light-years away as you are old shows you light from your birth year.', 'Ephemeris: a table, or a program, that says where the planets are on any date.', 'Zodiac: the band of sky that the Sun, Moon and planets move through.'],
    links: ['Ephemeris', 'Twilight', 'Zodiac', 'Astronomy Engine, which places the planets here = https://github.com/cosinekitty/astronomy'],
  },
  'seasons-sky': {
    words: ['Constellation: one of the 88 official areas of the sky, or the pattern of stars in it.', 'Asterism: a pattern that isn’t an official constellation, such as the Big Dipper or the Summer Triangle.', 'Zodiac: the constellations that the Sun passes in front of during the year.', 'Ecliptic: the Sun’s yearly path among the stars.', 'Heliacal rising: a star’s first dawn appearance after weeks hidden by the Sun. For the Egyptians, that of Sirius foretold the Nile flood.'],
    links: ['Constellation', 'Zodiac', 'Heliacal rising', 'IAU designated constellations'],
  },
  'visible-stars': {
    words: ['Apparent magnitude: how bright a star looks. Smaller numbers are brighter, and each step is about 2.5 times.', 'Limiting magnitude: the faintest that can be seen. In a perfectly dark place it is about 6.5.', 'Light pollution: the glow of towns that hides faint stars.', 'Bortle scale: a nine-step scale of how dark a night sky is.', 'Andromeda Galaxy (M31): the farthest thing that most people can see with their own eyes, 2.5 million light-years away.'],
    links: ['Apparent magnitude', 'Bortle scale', 'Light pollution', 'DarkSky International = https://darksky.org/'],
  },
  'milky-way-band': {
    words: ['Galactic plane: the flat middle of our galaxy’s disc, which we see edge-on as a band.', 'Galactic Centre: the middle, 27,000 light-years away in the direction of Sagittarius.', 'Bulge: the thick swarm of stars round the middle.', 'Great Rift: the long dark split in the band. It is a chain of dust clouds.', 'Barred spiral: a galaxy, like ours, whose arms start from a long bar of stars.'],
    links: ['Milky Way', 'Great Rift (astronomy)', 'Galactic Center', `NASA: galaxies = ${NASA}/universe/galaxies/`],
  },
  perseids: {
    words: ['Meteor: the streak of light when a grain burns up in our air. Shooting star is its everyday name.', 'Meteoroid and meteorite: the grain while still in space, and a piece that reaches the ground.', 'Meteoroid stream: the river of grit along a comet’s path.', 'Radiant: the point in the sky that a shower seems to spray from.', '109P/Swift–Tuttle: the comet that the Perseids come from.', 'Zenithal hourly rate: how many meteors you’d see in an hour under perfect conditions.'],
    links: ['Perseids', 'Comet Swift–Tuttle', 'Meteor shower', 'International Meteor Organization = https://www.imo.net/'],
  },
  aurora: {
    words: ['Aurora borealis and aurora australis: the northern lights and the southern lights.', 'Solar wind: the stream of charged particles that blows from the Sun.', 'Magnetosphere: the region of space ruled by the Earth’s magnetic field.', 'Auroral oval: the ring round each magnetic pole where the lights appear.', 'Kp index: a scale from 0 to 9 of how disturbed the Earth’s magnetism is. The higher it is, the farther from the poles the lights can be seen.'],
    links: ['Aurora', 'Magnetosphere', 'NOAA: aurora forecast = https://www.swpc.noaa.gov/products/aurora-30-minute-forecast', 'NOAA: tips on seeing the aurora = https://www.swpc.noaa.gov/content/tips-viewing-aurora'],
  },
  satellites: {
    words: ['Low Earth orbit: up to about 2,000 km high, where one lap takes about an hour and a half.', 'Geostationary orbit: 35,786 km above the equator, where a lap takes a day, so that a satellite hangs over one spot.', 'International Space Station (ISS): the brightest of them all, lived in without a break since November 2000.', 'Satellite constellation: a fleet that works together, such as Starlink or GPS.', 'Two-line elements: the short code in which orbits are published.'],
    links: ['Satellite', 'International Space Station', 'Geostationary orbit', 'CelesTrak, where these orbits come from = https://celestrak.org/', 'NASA: spot the station = https://www.nasa.gov/spot-the-station/'],
  },
  cultures: {
    words: ['Sky culture: a people’s own way of joining and naming the stars.', 'Asterism: any pattern of stars that people have picked out.', 'Pleiades: the star cluster also called the Seven Sisters, Subaru in Japan and Matariki in Aotearoa New Zealand.', 'Dark constellation: a shape seen in the dark dust clouds of the Milky Way, such as the Emu in the Sky of Aboriginal Australia.', 'Cultural astronomy: the study of what the sky means to different peoples.'],
    links: ['Cultural astronomy', 'Pleiades in folklore and literature', 'Australian Aboriginal astronomy', 'Stellarium’s sky cultures = https://github.com/Stellarium/stellarium-skycultures'],
  },
  'pole-star': {
    words: ['Axial precession: the slow wobble of the Earth’s axis, one round in about 26,000 years.', 'Precession of the equinoxes: its older name. Hipparchus noticed it in the 2nd century BC.', 'Polaris: today’s pole star, at the end of the Little Dipper’s handle.', 'Thuban: the pole star of the pyramid builders, in Draco, the Dragon.', 'Celestial pole: the still point of the turning sky.'],
    links: ['Axial precession', 'Pole star', 'Polaris', 'Thuban'],
  },
  'why-stars-twinkle': {
    words: ['Scintillation: the scientific word for twinkling.', 'Refraction: the bending of light as it passes between warmer and cooler air.', 'Turbulence: the swirling of the air that makes the pockets.', 'Seeing: astronomers’ word for how steady the air is.', 'Adaptive optics: mirrors that change shape hundreds of times a second to undo the blur.'],
    links: ['Twinkling', 'Astronomical seeing', 'Adaptive optics', 'ESO: adaptive optics = https://www.eso.org/public/teles-instr/technology/adaptive_optics/'],
  },
  'what-if': {
    words: ['Angular diameter: how wide something looks, as an angle. It depends on both size and distance.', 'Tidal force: the stretching pull that raises tides. It grows quickly as a body gets heavier or closer.', 'Roche limit: the distance within which a moon would be pulled to pieces.', 'Ring system: a disc of dust, ice and rock round a planet.', 'Albedo: how much light a surface sends back. The Moon’s is low, about that of worn tarmac.'],
    links: ['Angular diameter', 'Roche limit', 'Ring system', 'Albedo'],
  },
  // ---- Stars ----
  neighbourhood: {
    words: ['Local Bubble: the thinned-out patch of space that the Sun is passing through.', 'Orion Arm: the minor spiral arm that we live in.', 'Absolute magnitude: how bright a star would look from a standard distance of 32.6 light-years.', 'Luminosity: how much light a star really gives off.', 'Selection effect: a false picture that comes from what is easy to see. Bright stars look common only because they can be seen from far away.', 'Deneb: the far, brilliant tail star of Cygnus, the Swan.'],
    links: ['Orion Arm', 'Absolute magnitude', 'Deneb', 'List of nearest stars'],
  },
  'star-drift': {
    words: ['Proper motion: a star’s slow slide across the sky, as an angle each year.', 'Radial velocity: its speed straight toward us or away.', 'Barnard’s Star: the star with the fastest proper motion. It crosses a Moon’s width in about 180 years.', 'Ursa Major Moving Group: the family of stars that five of the Big Dipper’s seven belong to.', 'Gaia and Hipparcos: the European spacecraft that measured these motions.'],
    links: ['Proper motion', 'Ursa Major moving group', 'Barnard’s Star = https://en.wikipedia.org/wiki/Barnard%27s_Star', 'ESA: Gaia = https://www.cosmos.esa.int/web/gaia'],
  },
  'why-stars-have-colours': {
    words: ['Black-body radiation: the glow that anything gives off because it is warm.', 'Wien’s law: the hotter a thing is, the bluer its glow.', 'Stefan–Boltzmann law: twice as hot means sixteen times as much light.', 'Spectral class: the letters O, B, A, F, G, K and M that sort stars from hottest to coolest. The Sun is a G star.', 'Kelvin: degrees counted from absolute zero, the coldest that anything can be.'],
    links: ['Stellar classification', 'Black-body radiation', 'Wien’s displacement law = https://en.wikipedia.org/wiki/Wien%27s_displacement_law', 'Color index'],
  },
  'pattern-in-the-stars': {
    words: ['Hertzsprung–Russell diagram, or H–R diagram: the chart of true brightness against temperature.', 'Main sequence: the long band of stars that run on hydrogen.', 'Red giant: a swollen star that has used up the hydrogen in its middle.', 'White dwarf: a burnt-out core, hot but tiny.', 'Red dwarf: a small, cool star at the bottom of the main sequence, the commonest kind there is.', 'Turn-off point: the place where a cluster’s stars start to leave the main sequence. It gives the cluster’s age.'],
    links: ['Hertzsprung–Russell diagram', 'Main sequence', 'Red dwarf', 'The star catalogue used here = https://github.com/astronexus/HYG-Database'],
  },
  'why-the-sun-shines': {
    words: ['Nuclear fusion: joining small atomic nuclei into bigger ones.', 'Proton–proton chain: the three steps by which the Sun turns hydrogen into helium.', 'Proton and neutron: the two kinds of particle in a nucleus. A lone proton is the nucleus of hydrogen.', 'Deuterium: “heavy hydrogen”, one proton with one neutron.', 'Quantum tunnelling: the trick of the very small that lets protons meet when they shouldn’t have the strength.', 'E = mc²: Einstein’s rule that a little mass is worth a great deal of energy.'],
    links: ['Proton–proton chain', 'Solar core', 'Nuclear fusion', 'Quantum tunnelling'],
  },
  'how-stars-are-born': {
    words: ['Molecular cloud: a huge, cold, dark cloud, mostly of hydrogen, where stars form.', 'Jeans instability: the point at which a cloud’s weight beats its warmth, and it falls in. It is named after James Jeans.', 'Protostar: a star in the making, still gathering gas and not yet running on fusion.', 'Nebula: a cloud of gas and dust in space. The Orion Nebula is the nearest great nursery of big stars.', 'Open cluster: a family of young stars born together, such as the Pleiades.'],
    links: ['Star formation', 'Jeans instability', 'Protostar', 'Pillars of Creation'],
  },
  life: {
    words: ['Main sequence: the long, steady part of a star’s life, when it turns hydrogen into helium.', 'Red giant: a swollen old star, cool outside and very bright.', 'Planetary nebula: the glowing shell of gas that a dying Sun-like star sheds. It has nothing to do with planets.', 'White dwarf: the ember left behind.', 'Core-collapse supernova: the explosion of a heavy star whose middle has fallen in.', 'Neutron star and black hole: what such a star may leave.', 'Hertzsprung–Russell diagram: the chart of brightness against temperature on which astronomers follow a star’s life.'],
    links: ['Stellar evolution', 'Hertzsprung–Russell diagram', 'Supernova', 'Planetary nebula', `NASA: stars = ${NASA}/universe/stars/`],
  },
  'guest-star-of-1054': {
    words: ['SN 1054: the explosion’s proper name, SN for supernova and then the year.', 'Guest star: the old Chinese name for a star that appears where none was, and later goes away.', 'Crab Nebula, or Messier 1: the cloud that it left. It has the first place in Charles Messier’s list.', 'Supernova remnant: the wreckage of any exploded star.', 'Crab Pulsar: the spinning neutron star in the middle.', 'Synchrotron radiation: the bluish glow of electrons whirling in the pulsar’s magnetism.'],
    links: ['SN 1054', 'Crab Nebula', 'Crab Pulsar', `NASA: the Crab Nebula = ${NASA}/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-1/`],
  },
  'the-star-that-winks': {
    words: ['Eclipsing binary: two stars whose path we see edge-on, so that each hides the other in turn.', 'Algol: Beta Persei, in the constellation Perseus. It marks the head of the Gorgon Medusa.', 'Light curve: a graph of brightness against time.', 'Primary minimum: the deep dip, when the dim star covers the bright one. The shallow one is the secondary minimum.', 'Algol paradox: the lighter star is the older-looking one. The answer is that it has spilled much of its gas onto its partner.'],
    links: ['Algol', 'Eclipsing binary = https://en.wikipedia.org/wiki/Binary_star#Eclipsing_binaries', 'Light curve', 'AAVSO: watch variable stars yourself = https://www.aavso.org/'],
  },
  'sky-exoplanet': {
    words: ['Exoplanet: a planet of another star.', 'Parallax: the shift of near things against far ones when you move. Here it breaks the constellations.', 'Apparent magnitude: how bright a star looks from where you are.', 'Alpha Centauri: the nearest star system. From there the Sun would be a bright extra star in Cassiopeia.', 'Binary star: two stars that circle each other. A planet of one would have a second sun.'],
    links: ['Exoplanet', 'Extraterrestrial sky', 'Alpha Centauri', 'NASA Exoplanet Archive = https://exoplanetarchive.ipac.caltech.edu/'],
  },
  'hidden-worlds': {
    words: ['Transit: a planet crossing in front of its star, which dims by a tiny amount.', 'Radial velocity method: finding a planet by the wobble of its star.', 'Doppler shift: the change in colour of light from something moving toward us or away.', 'Hot Jupiter: a giant planet very close to its star.', '51 Pegasi b: the first planet found round a Sun-like star, by Michel Mayor and Didier Queloz in 1995.', 'Kepler and TESS: the NASA telescopes that found most of the transiting ones.'],
    links: ['Methods of detecting exoplanets', '51 Pegasi b', 'Hot Jupiter', 'NASA Exoplanet Archive = https://exoplanetarchive.ipac.caltech.edu/'],
  },
  'how-many-neighbours': {
    words: ['Drake equation: Frank Drake’s chain of seven guesses, multiplied together.', 'SETI: the search for extraterrestrial intelligence.', 'Fermi paradox: if others are common, where is everybody? It is named after the physicist Enrico Fermi.', 'Great Filter: the idea that some step on the way to a star-faring people is very hard to pass.', 'Technosignature: a sign of technology, such as a radio signal, that could be seen from afar.'],
    links: ['Drake equation', 'Fermi paradox', 'SETI Institute = https://www.seti.org/', 'Sandberg, Drexler and Ord: Dissolving the Fermi Paradox = https://arxiv.org/abs/1806.02404'],
  },
  // ---- Black holes and extremes ----
  'how-big-can-stars-get': {
    words: ['Red supergiant: a heavy star near its end, swollen and cool outside.', 'Solar radius: half the Sun’s width, 695,700 km. Astronomers measure stars in it.', 'Eddington limit: the brightness at which a star’s own light would push its outer layers away.', 'R136a1: the heaviest star known, in a neighbour galaxy, the Large Magellanic Cloud.', 'Stefan–Boltzmann law: the rule that gives a star’s size from its heat and brightness.'],
    links: ['List of largest stars', 'Red supergiant', 'Betelgeuse', 'Stephenson 2 DFK 1', 'UY Scuti'],
  },
  'strongest-magnet': {
    words: ['Magnetar: a neutron star with a monstrous magnetic field.', 'Tesla (T): the unit of magnetic strength. A fridge magnet has about 0.005, and a magnetar up to a hundred billion.', 'Starquake: a crack in the star’s stiff crust.', 'SGR 1806−20: the magnetar whose flash reached us in December 2004.', 'Soft gamma repeater: the name given to such stars before anyone knew what they were.', 'Dipole: a magnet with two ends, north and south.'],
    links: ['Magnetar', 'SGR 1806−20 = https://en.wikipedia.org/wiki/SGR_1806%E2%88%9220', 'Quake (natural phenomenon)', 'Orders of magnitude (magnetic field)'],
  },
  'brightest-explosion': {
    words: ['Gamma-ray burst (GRB): the flash itself.', 'Gamma rays: the light with the most energy of all, beyond X-rays.', 'Relativistic jet: a thin stream moving at almost the speed of light.', 'Collapsar: a heavy, spinning star that falls into a black hole and sends out jets.', 'Afterglow: the slower fading light, in X-rays, visible light and radio, once the burst is over.', 'GRB 221009A, or the BOAT: the brightest one ever recorded, named by its date.'],
    links: ['Gamma-ray burst', 'GRB 221009A', 'Collapsar', 'Vela (satellite)'],
  },
  'rain-from-space': {
    words: ['Cosmic ray: a bit of an atom that comes from space at almost the speed of light. Most are protons.', 'Air shower: all the bits that one cosmic ray sets off.', 'Muon: a particle like the electron, about 207 times as heavy, that lives only a moment.', 'Time dilation: the slowing of a moving clock, as seen by someone standing still.', 'Oh-My-God particle: the strongest cosmic ray ever caught, in 1991.', 'Pierre Auger Observatory: the largest cosmic ray catcher, spread over 3,000 square km of Argentina.'],
    links: ['Cosmic ray', 'Air shower (physics)', 'Muon', 'Oh-My-God particle', 'Pierre Auger Observatory', 'Victor Hess'],
  },
  'squeeze-the-sun': {
    words: ['Schwarzschild radius: the size at which something becomes a black hole. Karl Schwarzschild worked it out in 1916.', 'Escape velocity: the speed you need to get away for good.', 'White dwarf: a star’s mass in a ball the size of the Earth.', 'Chandrasekhar limit: the most that a white dwarf can weigh, 1.4 Suns. Subrahmanyan Chandrasekhar found it when he was 19.', 'Neutron star: a star crushed until it is as dense as the nucleus of an atom.', 'Gravitational time dilation: the slowing of time where gravity is strong.'],
    links: ['Schwarzschild radius', 'White dwarf', 'Neutron star', 'Chandrasekhar limit'],
  },
  'black-hole': {
    words: ['Event horizon: the point of no return.', 'Singularity: the middle, where our theories break down.', 'Spaghettification: being pulled into a string by the difference in pull between your head and your feet.', 'Gravitational redshift: the reddening of light as it climbs out of strong gravity.', 'Photon sphere: the distance at which light itself can circle the hole.', 'General relativity: Einstein’s theory of gravity, from 1915, which predicts all of this.'],
    links: ['Black hole', 'Event horizon', 'Spaghettification', `NASA: black holes = ${NASA}/universe/black-holes/`],
  },
  'middle-of-the-galaxy': {
    words: ['Sagittarius A* (Sgr A*): the black hole in the middle of the Milky Way. Say “A star”.', 'Supermassive black hole: one that weighs millions of Suns or more.', 'S-stars: the stars that race round it. S2 is the best known.', 'Pericentre: the closest point of an orbit.', 'Kepler’s third law: the rule that ties the size of an orbit to its time, and so weighs what is in the middle.', 'Gravitational redshift: light made redder by climbing out of strong gravity, seen in S2 in 2018.'],
    links: ['Sagittarius A*', 'Sagittarius A* cluster', 'S2 (star)', 'Nobel Prize in Physics 2020 = https://www.nobelprize.org/prizes/physics/2020/summary/'],
  },
  pulsars: {
    words: ['Pulsar: short for “pulsating radio source”. It doesn’t really pulse. It spins.', 'Neutron star: the crushed core that an exploding star leaves.', 'Millisecond pulsar: one that turns hundreds of times a second, spun up by gas from a partner star.', 'PSR B1919+21: the first one found. The team nicknamed it LGM-1, for “little green men”.', 'Magnetar: a neutron star with an even fiercer magnetic field.'],
    links: ['Pulsar', 'Jocelyn Bell Burnell', 'PSR B1919+21', 'Pulsar map on the Voyager records = https://www.johnstonsarchive.net/astro/pulsarmap.html'],
  },
  ripples: {
    words: ['Gravitational waves: ripples in space itself, sent out by heavy things that speed up.', 'LIGO: the Laser Interferometer Gravitational-Wave Observatory, the two American detectors that caught the first.', 'Interferometer: an instrument that compares the lengths of two arms with laser light.', 'GW150914: the name of that first catch, from its date, 14 September 2015.', 'Inspiral, merger and ringdown: the closing in, the joining and the settling.', 'Chirp: the rising note that the waves make if you turn them into sound.'],
    links: ['Gravitational wave', 'First observation of gravitational waves', 'LIGO = https://www.ligo.caltech.edu/', 'Gravitational Wave Open Science Center = https://gwosc.org/'],
  },
  'where-gold-comes-from': {
    words: ['Neutron star merger: two dead stars spiralling into one.', 'Kilonova: the glow of the cloud that such a crash throws out.', 'r-process: short for “rapid”. Atoms swallow neutrons faster than they can decay, and so grow very heavy.', 'GW170817: the crash seen on 17 August 2017, in the galaxy NGC 4993.', 'Magnetar: a neutron star with monstrous magnetism, whose flares may also make gold.', 'Multi-messenger astronomy: watching one event in several ways at once, here with ripples in space and with light.'],
    links: ['GW170817', 'Kilonova', 'R-process', 'LIGO: about GW170817 = https://www.ligo.caltech.edu/page/press-release-gw170817'],
  },
  'light-bent-into-rings': {
    words: ['Gravitational lens: anything heavy enough to bend the light of things behind it.', 'Einstein ring: the full circle that you see when everything is exactly in line.', 'Einstein Cross: a quasar seen four times round a nearer galaxy.', 'Strong and weak lensing: bending that you can see at a glance, and bending so slight that it shows only when thousands of galaxies are averaged.', 'General relativity: Einstein’s theory that weight bends space. An eclipse in 1919 gave the first test of it with starlight.'],
    links: ['Gravitational lens', 'Einstein ring', 'Einstein Cross', 'Eddington experiment'],
  },
  'what-is-a-quasar': {
    words: ['Quasar: from “quasi-stellar radio source”, something like a star that gives off radio waves.', 'Accretion disc: the flat whirl of hot gas round a black hole.', 'Active galactic nucleus: the general name for a galaxy’s middle that is lit up by a feeding black hole.', 'Relativistic jet: a beam of matter shot out at nearly the speed of light.', 'Redshift: the stretching of light by the growth of space, which showed how far away quasars are.', '3C 273: the first one understood, in Virgo.'],
    links: ['Quasar', '3C 273', 'Accretion disk', 'Active galactic nucleus'],
  },
  // ---- Galaxies, and the whole universe ----
  'grand-tour': {
    words: ['Nebula: a cloud of gas and dust between the stars.', 'Globular cluster: a ball of up to a million very old stars, held together by its own weight.', 'Open cluster: a loose family of young stars.', 'Supernova remnant: the wreckage of an exploded star, such as the Crab Nebula.', 'Messier catalogue: Charles Messier’s list, from the 1700s, of fuzzy things that aren’t comets. M31 and M42 are numbers in it.'],
    links: ['Messier object', 'Nebula', 'Globular cluster', `NASA: Hubble’s Messier catalogue = ${NASA}/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/`],
  },
  'all-of-time-in-a-year': {
    words: ['Cosmic Calendar: the whole history of the universe squeezed into one year.', 'Carl Sagan: the American astronomer who made it famous, in The Dragons of Eden and on television in Cosmos.', 'Great Oxidation Event: when tiny living things first filled the air with oxygen.', 'Cambrian explosion: when most of the main kinds of animals appear in the rocks, within a short time.', 'Deep time: the huge ages of the Earth and the universe, too long to feel.'],
    links: ['Cosmic Calendar', 'Timeline of life', 'Cambrian explosion', 'Great Oxidation Event'],
  },
  'how-many-galaxies': {
    words: ['Hubble Ultra-Deep Field: the picture taken in 2003 and 2004 of a spot in the constellation Fornax.', 'Hubble Deep Field: the first try, in 1995, in the Great Bear.', 'Observable universe: the part whose light has had time to reach us. There is surely more beyond it.', 'Exposure: how long light is gathered for one picture.', 'Redshift: the stretching of old light by the growth of space. The reddest specks are among the farthest.'],
    links: ['Hubble Ultra-Deep Field', 'Hubble Deep Field', 'Galaxy', 'Observable universe'],
  },
  'why-galaxies-have-arms': {
    words: ['Density wave: a slow-moving crowding in the disc, the “traffic jam”. C. C. Lin and Frank Shu worked out the idea in 1964.', 'Winding problem: the puzzle that arms made of fixed stars would soon wrap up tight.', 'Differential rotation: the inner parts going round in less time than the outer ones.', 'Grand design spiral: a galaxy with two clear, sweeping arms, such as the Whirlpool, M51.', 'Flocculent spiral: one with many short, patchy arms. Those may form in a different way.'],
    links: ['Density wave theory', 'Spiral galaxy', 'Whirlpool Galaxy'],
  },
  'dark-matter': {
    words: ['Dark matter: whatever it is that pulls but does not shine.', 'Rotation curve: a graph of how fast a galaxy’s stars go round at each distance from its middle.', 'Halo: the huge ball of dark matter that a galaxy sits in.', 'Vera Rubin: the astronomer whose careful measurements, with Kent Ford, in the 1970s convinced most people.', 'Bullet Cluster: two crashed clusters of galaxies where the weight and the gas have come apart.', 'WIMPs and axions: two kinds of unknown particle that it might be. Neither has been found.'],
    links: ['Dark matter', 'Galaxy rotation curve', 'Vera Rubin', 'Bullet Cluster', `NASA: dark matter = ${NASA}/dark-matter/`],
  },
  'local-group': {
    words: ['Local Group: our small cluster of galaxies, about 10 million light-years across.', 'Dwarf galaxy: a small one, with thousands to a few billion stars.', 'Satellite galaxy: one that circles a bigger galaxy.', 'Large and Small Magellanic Clouds: two satellites of the Milky Way, easy to see from the south.', 'Triangulum Galaxy (M33): the third largest member.', 'Virgo Supercluster and Laniakea: the larger crowds that we are part of.'],
    links: ['Local Group', 'Magellanic Clouds', 'Triangulum Galaxy', 'McConnachie, 2012: the list used here = https://arxiv.org/abs/1204.1562'],
  },
  collision: {
    words: ['Andromeda–Milky Way collision: the possible crash. The galaxy it might leave has been nicknamed Milkomeda.', 'Transverse velocity: Andromeda’s sideways speed, the hard thing to measure.', 'Tidal tail: a long stream of stars pulled out as galaxies pass.', 'Elliptical galaxy: a round or oval one without arms, as is often left by a merger.', 'Dynamical friction: the drag that lets passing galaxies sink together.'],
    links: ['Andromeda–Milky Way collision', 'Galaxy merger', 'Sawala and others, 2025 = https://arxiv.org/abs/2408.00064'],
  },
  'light-time': {
    words: ['Look-back time: how long ago the light that you see now set out.', 'Light-second and light-minute: how far light goes in that time. The Moon is 1.3 light-seconds away.', 'Light cone: everything whose light can have reached you by now.', 'Ole Rømer: the astronomer who first showed, in 1676, that light takes time.'],
    links: ['Speed of light', 'Light-year', 'Ole Rømer', 'Light cone'],
  },
  'the-cosmic-web': {
    words: ['Cosmic web: the pattern of threads, knots and gaps that matter makes across space.', 'Filament: a long thread of galaxies, gas and dark matter.', 'Void: a huge region with very few galaxies.', 'Galaxy cluster: hundreds or thousands of galaxies held together, where threads meet.', 'Supercluster: a group of clusters. Ours has been named Laniakea.', 'Dark matter halo: a clump of dark matter in which galaxies form.', 'N-body simulation: working out how many things move under each other’s pull.'],
    links: ['Galaxy filament', 'Void (astronomy)', 'Laniakea Supercluster', 'N-body simulation'],
  },
  'what-shape-is-space': {
    words: ['Curvature: how far space departs from the flat rules of school geometry.', 'Geodesic: the straightest possible line on a curved surface, or through curved space.', 'Euclidean geometry: the geometry of flat space, set down by Euclid.', 'Critical density: just the amount of matter and energy that makes space flat.', 'Topology: how space joins up, whatever its curve.', 'Cosmic microwave background: the oldest light, whose blotches were used as the ruler.'],
    links: ['Shape of the universe', 'Curved space', 'Non-Euclidean geometry', 'Cosmic microwave background'],
  },
  'galaxy-that-eats-galaxies': {
    words: ['Sagittarius Dwarf Spheroidal Galaxy: the small galaxy that ours is pulling apart.', 'Tidal stream: a trail of stars torn from a small galaxy or a star cluster.', 'Tidal force: the difference in pull between the near side and the far side of a thing.', 'Gaia-Enceladus, or the Gaia Sausage: a galaxy that ours swallowed about ten billion years ago.', 'Galactic halo: the huge, thin ball of old stars and dark matter round our galaxy’s disc.', 'Dwarf galaxy: a small one, with up to a few billion stars.'],
    links: ['Sagittarius Dwarf Spheroidal Galaxy', 'Stellar streams = https://en.wikipedia.org/wiki/Stellar_kinematics#Stellar_streams', 'Gaia Sausage', 'ESA: Gaia = https://www.cosmos.esa.int/web/gaia'],
  },
  'kinds-of-galaxies': {
    words: ['Hubble sequence, or tuning fork: the chart of galaxy shapes, drawn up by Edwin Hubble in 1926.', 'Elliptical galaxy: a round or oval swarm of mostly old stars.', 'Lenticular galaxy: one shaped like a lens, a disc without arms.', 'Barred spiral: a spiral with a bar of stars across its middle.', 'Irregular galaxy: one with no clear shape.', 'Galaxy merger: two galaxies becoming one.'],
    links: ['Galaxy morphological classification', 'Elliptical galaxy', 'Barred spiral galaxy', 'Irregular galaxy', 'Galaxy Zoo: help to sort them = https://www.zooniverse.org/projects/zookeeper/galaxy-zoo/'],
  },
  'how-big-is-the-universe': {
    words: ['Observable universe: the part whose light has had time to reach us.', 'Particle horizon: its edge, about 46.5 billion light-years away.', 'Laniakea: our home supercluster of galaxies, mapped in 2014.', 'Supercluster: a huge, loose gathering of groups and clusters of galaxies.', 'Cosmic web: the pattern of threads and gaps that galaxies make on the largest scales.', 'Order of magnitude: a tenfold step.'],
    links: ['Observable universe', 'Laniakea Supercluster', 'Shape of the universe', 'Powers of Ten (film series)', 'Oort cloud'],
  },
  'first-three-minutes': {
    words: ['Big Bang nucleosynthesis: the making of the first atomic nuclei, minutes after the start.', 'Nucleus: the heart of an atom, made of protons and neutrons.', 'Neutron: a particle like the proton but with no charge. On its own it lasts about 15 minutes.', 'Deuterium: heavy hydrogen, one proton and one neutron. It is the first step to helium.', 'Metals: what astronomers call every element beyond helium, even oxygen.'],
    links: ['Big Bang nucleosynthesis', 'Chronology of the universe', 'Deuterium', 'The First Three Minutes'],
  },
  'what-the-universe-is-made-of': {
    words: ['Dark energy: whatever is making the universe grow faster and faster.', 'Dark matter: something that pulls but gives no light.', 'Baryonic matter: the scientists’ name for ordinary stuff, made of atoms.', 'Cosmological constant (Λ, lambda): Einstein’s name for a push built into space itself. It is the simplest kind of dark energy.', 'Lambda-CDM: the standard recipe. CDM stands for cold dark matter.', 'Type Ia supernova: an exploding star of known brightness, used to measure distance.'],
    links: ['Dark energy', 'Lambda-CDM model', 'Accelerating expansion of the universe', 'Dark Energy Spectroscopic Instrument'],
  },
  expansion: {
    words: ['Hubble–Lemaître law: the farther a galaxy is, the faster it recedes. It is named after Edwin Hubble and Georges Lemaître.', 'Hubble constant: how fast, about 70 km a second for every 3.26 million light-years. Two good ways of measuring it disagree, which is called the Hubble tension.', 'Redshift: the stretching of light on its way through growing space.', 'Big Bang: the hot, dense start, 13.8 billion years ago.', 'Dark energy: whatever is making the growth speed up.', 'Zone of Avoidance: the part of the sky hidden behind the Milky Way, which leaves the gap in this map.', 'Cosmic web: the net of threads and walls that galaxies form.'],
    links: ['Expansion of the universe', 'Hubble’s law = https://en.wikipedia.org/wiki/Hubble%27s_law', 'Zone of Avoidance', 'The galaxy survey used here = https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=J/ApJS/199/26'],
  },
  'dark-night': {
    words: ['Olbers’s paradox: the name of this puzzle, after Heinrich Olbers, who wrote about it in 1823. Others had raised it before.', 'Observable universe: as far as light has had time to come from.', 'Steady state: an old idea that the universe has always looked the same. The dark sky is one sign against it.', 'Eureka: Edgar Allan Poe’s book of 1848, with his guess in it.', 'Redshift: the stretching of light that takes the oldest glow beyond our sight.'],
    links: ['Olbers’s paradox = https://en.wikipedia.org/wiki/Olbers%27_paradox', 'Observable universe', 'Eureka: A Prose Poem = https://en.wikipedia.org/wiki/Eureka:_A_Prose_Poem'],
  },
  'oldest-light': {
    words: ['Cosmic microwave background (CMB): the name of the glow.', 'Recombination: the moment when electrons settled into atoms and the fog cleared.', 'Surface of last scattering: the “wall” that we see.', 'Anisotropies: the tiny warm and cool blotches.', 'Arno Penzias and Robert Wilson: they found the glow by accident in 1964, as a hiss that wouldn’t go away.', 'COBE, WMAP and Planck: the spacecraft that mapped it.'],
    links: ['Cosmic microwave background', 'Recombination (cosmology)', 'Discovery of cosmic microwave background radiation', 'NASA: WMAP, whose map this is = https://lambda.gsfc.nasa.gov/product/wmap/dr5/'],
  },
  'the-end': {
    words: ['Heat death, or Big Freeze: the slow fading described here.', 'Degenerate Era: the age when only dead stars are left.', 'Hawking radiation: the faint glow by which black holes should slowly shrink. Stephen Hawking worked it out in 1974, and nobody has seen it yet.', 'Big Crunch and Big Rip: two other endings, in which everything falls together or is torn apart.', 'Dark energy: the unknown thing on which the ending depends.', 'Googol: 1 followed by 100 zeros.'],
    links: ['Future of an expanding universe', 'Heat death of the universe', 'Hawking radiation', 'Adams and Laughlin, 1997: A Dying Universe = https://arxiv.org/abs/astro-ph/9701131'],
  },
  // ---- How we know ----
  'how-we-know': {
    words: ['Cosmic distance ladder: the chain of methods, each resting on the one below.', 'Parallax: the shift of something near against something far when you change your place.', 'Eratosthenes: the librarian of Alexandria who measured the Earth.', 'Transit of Venus: Venus crossing the face of the Sun. Timing it from far-apart places in the 1760s gave the distance to the Sun.', 'Ole Rømer: he used Io’s eclipses to show that light takes time.'],
    links: ['Cosmic distance ladder', 'Transit of Venus', 'Ole Rømer', 'Philosophical Transactions, 1771 = https://archive.org/details/philtrans09407043'],
  },
  'measure-the-earth': {
    words: ['Eratosthenes: head of the library at Alexandria, who also drew one of the first maps of the world with a grid.', 'Syene: today’s Aswan, close to the Tropic of Cancer.', 'Stadion: a Greek unit of length. Its exact size isn’t known.', 'Circumference: the distance all the way round, 40,075 km at the equator.', 'Gnomon: an upright stick used for its shadow.'],
    links: ['Eratosthenes', 'Earth’s circumference = https://en.wikipedia.org/wiki/Earth%27s_circumference', 'Tropic of Cancer'],
  },
  parallax: {
    words: ['Parallax: the yearly sway of near stars against far ones.', 'Parsec: the distance at which the sway is one arcsecond, 3.26 light-years. The word joins “parallax” and “second”.', 'Arcsecond: 1/3600 of a degree, about the width of a coin seen from 4 or 5 km.', '61 Cygni: the first star to have its distance measured, by Friedrich Bessel in 1838.', 'Gaia: the European spacecraft that has measured nearly two billion stars.'],
    links: ['Stellar parallax', 'Parsec', 'Friedrich Wilhelm Bessel', 'ESA: Gaia = https://www.cosmos.esa.int/web/gaia'],
  },
  'weigh-a-planet': {
    words: ['Kepler’s third law: the square of the time for one lap goes with the cube of the distance.', 'Law of universal gravitation: Isaac Newton’s rule that explains it.', 'Mass and weight: mass is how much stuff there is, and weight is how hard gravity pulls on it. You “weigh” a planet by finding its mass.', 'Gravitational constant (G): the number that turns pull into kilograms. Henry Cavendish’s experiment of 1798 pinned it down.'],
    links: ['Kepler’s laws of planetary motion = https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion', 'Cavendish experiment', 'Planetary mass', `NASA: orbits and Kepler’s laws = ${NASA}/solar-system/orbits-and-keplers-laws/`],
  },
  'finding-a-hidden-planet': {
    words: ['Perturbation: a small push off course by another body’s pull.', 'Neptune: the planet found this way on 23 September 1846.', 'Urbain Le Verrier and John Couch Adams: the two who worked out where to look.', 'Trans-Neptunian object: anything that circles the Sun beyond Neptune.', 'Planet Nine: a planet that some astronomers suspect today, for a similar reason. It hasn’t been found.'],
    links: ['Discovery of Neptune', 'Urbain Le Verrier', 'Planet Nine', `NASA: Neptune = ${NASA}/neptune/`],
  },
  'ghost-particles': {
    words: ['Neutrino: “little neutral one” in Italian. It has almost no weight and no electric charge.', 'Weak force: the only force, apart from gravity, that a neutrino feels. It works over tiny distances.', 'Flavours: the three kinds, electron, muon and tau. Neutrinos change from one to another as they fly.', 'Cherenkov light: the blue flash by which big water tanks catch them.', 'Super-Kamiokande and IceCube: two great detectors, one in a Japanese mine and one in the ice at the South Pole.'],
    links: ['Neutrino', 'Super-Kamiokande', 'IceCube Neutrino Observatory', 'SN 1987A', 'IceCube = https://icecube.wisc.edu/'],
  },
  'stars-that-beat': {
    words: ['Cepheid variable: a star of this beating kind, named after Delta Cephei.', 'Period–luminosity relation, or Leavitt’s law: the slower the beat, the brighter the star.', 'Standard candle: anything whose true brightness is known, so that its faintness gives its distance.', 'Henrietta Swan Leavitt: the Harvard astronomer who found the rule.', 'V1: Edwin Hubble’s star in Andromeda, which showed that there are other galaxies.'],
    links: ['Classical Cepheid variable', 'Henrietta Swan Leavitt', 'Period–luminosity relation', 'Templeton and others, 2011: Hubble’s first Cepheid = https://arxiv.org/abs/1111.0262'],
  },
  starlight: {
    words: ['Spectroscopy: reading light by spreading it into its colours.', 'Spectrum: the spread-out colours. The plural is spectra.', 'Absorption lines, or Fraunhofer lines: the dark gaps in the Sun’s spectrum, mapped by Joseph von Fraunhofer in 1814.', 'Doppler shift: the slide of the whole pattern when a star moves toward us or away.', 'Cecilia Payne-Gaposchkin: the astronomer who found that stars are mostly hydrogen and helium.', 'Helium: found in the Sun’s light before it was found on Earth. The name comes from helios, the Sun.'],
    links: ['Astronomical spectroscopy', 'Fraunhofer lines', 'Cecilia Payne-Gaposchkin', 'The measured star spectra used here = https://archive.stsci.edu/hlsps/reference-atlases/cdbs/grid/pickles/'],
  },
  'other-light': {
    words: ['Electromagnetic spectrum: all kinds of light together, from radio waves to gamma rays.', 'Wavelength: the distance from one crest of a wave to the next. It sets the kind of light.', 'Infrared and ultraviolet: just beyond the red and the violet ends of what we see.', 'False colour: colours chosen to show light that we can’t see.', 'Atmospheric window: a range of light that the air lets through. Visible light and radio are the main two.'],
    links: ['Electromagnetic spectrum', 'Infrared astronomy', 'X-ray astronomy', 'Aladin Lite: explore these sky maps = https://aladin.cds.unistra.fr/AladinLite/'],
  },
  galileo: {
    words: ['Sidereus Nuncius: “The Starry Messenger”, the little book of March 1610 in which Galileo told the world.', 'Galilean moons: Io, Europa, Ganymede and Callisto.', 'Geocentric and heliocentric: with the Earth in the middle, and with the Sun in the middle.', 'Phases of Venus: its changing shape. Only a planet that circles the Sun could show them all.', 'Nicolaus Copernicus: he had put the Sun in the middle in 1543.'],
    links: ['Sidereus Nuncius', 'Galilean moons', 'Phases of Venus', 'Galileo’s own words, in English = https://bertie.ccsu.edu/naturesci/Cosmology/GalileoStarry.html'],
  },
  telescope: {
    words: ['Aperture: the width of the main lens or mirror. It matters most.', 'Magnification: how many times wider things look. Change the eyepiece and it changes.', 'Refractor and reflector: telescopes that gather light with a lens, and with a mirror.', 'Field of view: the width of the patch of sky that you see.', 'Seeing: how steady the air is.', 'Averted vision: looking slightly to one side of a faint thing, where your eye is more sensitive.'],
    links: ['Optical telescope', 'Aperture', 'Averted vision', 'Sky & Telescope: choosing a telescope = https://skyandtelescope.org/astronomy-equipment/how-to-choose-a-telescope/'],
  },
  'earth-telescope': {
    words: ['Event Horizon Telescope (EHT): the worldwide team and its linked dishes.', 'Very-long-baseline interferometry (VLBI): making one great telescope out of dishes far apart.', 'Baseline: the line between two dishes. The longer it is, the finer the detail.', 'M87*: the black hole in the picture, 6.5 billion times as heavy as the Sun.', 'Black hole shadow: the dark middle of the ring.', 'Microarcsecond: a millionth of an arcsecond. The ring is about 42 of them across.'],
    links: ['Event Horizon Telescope', 'Very-long-baseline interferometry', 'Messier 87', 'EHT Collaboration = https://eventhorizontelescope.org/', 'The first of the EHT papers = https://doi.org/10.3847/2041-8213/ab0ec7'],
  },
  // ---- Journeys ----
  'how-fast-are-you-moving': {
    words: ['Relativity of motion: motion can only be measured against something else. Galileo wrote about it in 1632.', 'Frame of reference: the thing that you call “still” while you measure.', 'Orbital speed: about 30 km a second for the Earth round the Sun.', 'Galactic year: the Sun’s lap round the Milky Way, some 230 million years.', 'CMB dipole: the oldest light is a touch warmer ahead of us and cooler behind, which shows how fast we move against it: 370 km a second.'],
    links: ['Galactic year', 'Frame of reference', 'Galilean invariance', 'Cosmic microwave background'],
  },
  'why-rockets-are-so-big': {
    words: ['Rocket equation: the rule that ties a rocket’s speed to its fuel. Konstantin Tsiolkovsky published it in 1903.', 'Delta-v: the total change of speed that a craft can make. It is the true currency of space travel.', 'Payload: the part that you want to send.', 'Stage: a part of a rocket with its own engines, dropped when empty.', 'Exhaust velocity: how fast the gas shoots out. Faster means less fuel.', 'Saturn V: the three-stage rocket that took people to the Moon.'],
    links: ['Tsiolkovsky rocket equation', 'Multistage rocket', 'Saturn V', 'Delta-v budget'],
  },
  'why-astronauts-float': {
    words: ['Free fall: moving under gravity alone.', 'Microgravity: the near-weightless state inside an orbiting ship.', 'Newton’s cannonball: the thought experiment on this page, from Isaac Newton’s book A Treatise of the System of the World.', 'Orbital velocity: the sideways speed that you need, about 7.8 km a second close to the Earth.', 'Escape velocity: about 11.2 km a second, enough to leave for good.'],
    links: ['Newton’s cannonball = https://en.wikipedia.org/wiki/Newton%27s_cannonball', 'Weightlessness', 'Orbit', 'Free fall'],
  },
  'how-spacecraft-steer': {
    words: ['Star tracker: the camera that finds which way a craft is facing.', 'Attitude: which way it faces, as opposed to where it is.', 'Deep Space Network: NASA’s great dishes in California, Spain and Australia.', 'Ranging: finding distance by timing an echo.', 'Doppler tracking: finding speed from the change in pitch of the radio signal.', 'Pulsar navigation: finding your place from the ticks of pulsars, with no help from Earth.'],
    links: ['Star tracker', 'NASA Deep Space Network', 'Pulsar-based navigation', 'NASA: what the dishes are doing now = https://eyes.nasa.gov/apps/dsn-now/'],
  },
  'where-to-park-a-telescope': {
    words: ['Lagrange points: the five places, called L1 to L5. Leonhard Euler found three and Joseph-Louis Lagrange the other two.', 'L2: the one on Earth’s night side, home of the James Webb telescope.', 'Halo orbit: the loop that a craft makes round such a point.', 'Station-keeping: the small pushes that hold it there.', 'Trojan asteroids: rocks gathered at the L4 and L5 points, which are steady. Jupiter has thousands.'],
    links: ['Lagrange point', 'James Webb Space Telescope', 'Halo orbit', `NASA: Webb’s orbit = ${NASA}/mission/webb/orbit/`],
  },
  'edge-of-space': {
    words: ['Kármán line: the usual border of space, 100 km up, named after Theodore von Kármán.', 'Troposphere, stratosphere, mesosphere and thermosphere: the layers of the air, from the ground up. Weather happens in the lowest.', 'Scale height: how far you climb for the air to thin by the same factor each time.', 'Suborbital flight: up into space and down again, without going round.', 'Low Earth orbit: the nearest place where you can stay.'],
    links: ['Kármán line', 'Atmosphere of Earth', 'Sub-orbital spaceflight', 'U.S. Standard Atmosphere'],
  },
  'to-the-moon': {
    words: ['Trans-lunar injection: the great push that sends a craft from Earth orbit to the Moon.', 'Free-return trajectory: a path that swings round the Moon and home again without engines. It saved Apollo 13.', 'Sphere of influence: the region where one body’s pull matters most.', 'Lunar orbit insertion: the braking that lets the Moon catch you.', 'Apollo 11: the first landing, on 20 July 1969, with Neil Armstrong, Buzz Aldrin and Michael Collins.'],
    links: ['Trans-lunar injection', 'Free-return trajectory', 'Apollo 11', 'NASA: Apollo 11 timeline = https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm'],
  },
  'mars-life': {
    words: ['Sol: a Martian day, 24 hours and 40 minutes.', 'Atmospheric pressure: the weight of the air. On Mars it is under 1% of ours, so low that water boils away.', 'Perchlorates: salts in the soil of Mars that are poisonous to us.', 'Phobos and Deimos: the two moons.', 'Gale Crater: where the rover Curiosity has driven since 2012.', 'Conjunction: when the Sun comes between Mars and the Earth, and radio goes quiet for about two weeks.'],
    links: ['Climate of Mars', 'Timekeeping on Mars', 'Phobos (moon)', `NASA: Mars = ${NASA}/mars/`, 'NASA: Mars24 clock = https://www.giss.nasa.gov/tools/mars24/'],
  },
  slingshot: {
    words: ['Gravity assist, or gravitational slingshot: the proper name for stealing speed.', 'Hyperbolic trajectory: the open, one-pass path round the planet.', 'Conservation of momentum: what the craft gains, the planet loses.', 'Frame of reference: seen from Jupiter there is no gain, but seen from the Sun there is.', 'Voyager 2: the craft that used four planets in a row, from 1979 to 1989.'],
    links: ['Gravity assist', 'Voyager 2', 'Hyperbolic trajectory', `NASA: gravity assists = ${NASA}/learn/basics-of-space-flight/primer/`],
  },
  voyager: {
    words: ['Heliosphere: the bubble blown by the solar wind.', 'Heliopause: its edge. Voyager 1 crossed it in 2012 and Voyager 2 in 2018.', 'Interstellar space: what lies beyond.', 'Golden Record: the disc of sounds and pictures that each Voyager carries.', 'Grand Tour: the rare line-up of the late 1970s that let one craft visit all four giant planets.', 'Light-day: how far light goes in a day, 26 billion km.'],
    links: ['Voyager program', 'Heliosphere', 'Voyager Golden Record', `NASA: where the Voyagers are now = ${NASA}/mission/voyager/where-are-voyager-1-and-voyager-2-now/`],
  },
  'could-we-reach-the-stars': {
    words: ['Time dilation: time running slower for whoever moves fast.', 'Special relativity: Einstein’s theory of 1905, which predicts it.', 'Lorentz factor: how many times slower.', 'Twin paradox: the traveller comes home younger than the twin who stayed.', 'Constant acceleration: a steady push. At 1 g you would feel your normal weight all the way.', 'Breakthrough Starshot: a plan to send tiny probes to Alpha Centauri, pushed by lasers.'],
    links: ['Space travel under constant acceleration', 'Time dilation', 'Twin paradox', 'Breakthrough Starshot'],
  },
  'visitors-from-other-stars': {
    words: ['Interstellar object: a comet or asteroid that doesn’t belong to any star.', 'Hyperbolic orbit: an open path, too fast for the Sun to hold.', '1I/ʻOumuamua: the first, found in 2017. The name is Hawaiian for a scout or messenger from afar.', '2I/Borisov: the second, a comet found in 2019 by Gennadiy Borisov.', '3I/ATLAS: the third, found in 2025.', 'Eccentricity: the shape of an orbit as a number. Above 1, it never closes.'],
    links: ['Interstellar object', '1I/ʻOumuamua = https://en.wikipedia.org/wiki/1I/%CA%BBOumuamua', '2I/Borisov', '3I/ATLAS'],
  },
  // ---- Space and life on Earth ----
  'star-sailing': {
    words: ['Wayfinding: finding your way at sea without instruments.', 'Celestial navigation: finding your place from the Sun, Moon and stars.', 'Latitude: how far north or south you are. The pole star’s height above the horizon gives it.', 'Zenith star: one that passes straight overhead. Hōkūleʻa, or Arcturus, does so over Hawaiʻi.', 'Mau Piailug: the master navigator from Satawal who taught the art again.', 'Hōkūleʻa: also the name of the voyaging canoe launched in 1975.'],
    links: ['Polynesian navigation', 'Hōkūleʻa', 'Mau Piailug', 'Polynesian Voyaging Society = https://www.hokulea.com/'],
  },
  rainbow: {
    words: ['Refraction: the bending of light as it goes from air into water and back.', 'Dispersion: the spreading of white light into colours, because each bends by its own amount.', 'Antisolar point: the point straight opposite the Sun, where the shadow of your head is. The bow is a circle round it.', 'Secondary bow: the fainter outer one, with its colours reversed, made by two bounces inside each drop.', 'Alexander’s band: the darker sky between the two bows.', '22° halo: a ring round the Sun or Moon, made by ice crystals and not by rain.'],
    links: ['Rainbow', 'Dispersion (optics)', 'Alexander’s band = https://en.wikipedia.org/wiki/Alexander%27s_band', '22° halo'],
  },
  'dinosaur-sky': {
    words: ['Cretaceous: the last age of the big dinosaurs, from 143 to 66 million years ago.', 'Galactic year: one lap of the Sun round the Milky Way, some 230 million years.', 'Stellar drift: the slow scattering of the stars, which pulls every constellation apart.', 'Tidal acceleration: the Moon’s slow braking of the Earth, which has made the days longer since.', 'Tyrannosaurus rex: it lived nearer in time to us than to Stegosaurus.'],
    links: ['Cretaceous', 'Galactic year', 'Tidal acceleration', 'AGU: a fossil shell shows shorter days = https://news.agu.org/press-release/ancient-shell-shows-days-were-half-hour-shorter-70-million-years-ago/'],
  },
  chicxulub: {
    words: ['Chicxulub crater: the scar that it left, named after a village in Yucatán, Mexico, near its middle. In Maya it is said roughly “CHEEK-shoo-loob”.', 'Chicxulub impactor: the asteroid itself.', 'Cretaceous–Paleogene (K–Pg) extinction: the dying-out that followed, of about three quarters of all kinds of plants and animals. An older name is K–T.', 'K–Pg boundary: the thin layer of clay that marks the day in the rocks.', 'Iridium: the rare metal in that layer. Luis and Walter Alvarez, father and son, and their team found it there in 1980.', 'Ejecta: the rock thrown out of a crater.', 'Impact winter: the dark and cold after a great impact.', 'Shocked quartz: sand grains with a pattern that only a violent blow can make.'],
    links: ['Chicxulub crater', 'Cretaceous–Paleogene extinction event', 'Cretaceous–Paleogene boundary', 'Alvarez hypothesis', 'Impact winter'],
  },
  asteroids: {
    words: ['Near-Earth object: an asteroid or comet whose path comes close to ours.', 'Potentially hazardous asteroid: one over about 140 metres that can come within 7.5 million km of our orbit.', 'Planetary defence: finding such things, and being ready to push them aside.', 'Torino scale: from 0 to 10, how worried to be about one asteroid.', 'Apophis: about 340 metres wide. It will pass closer than our TV satellites on 13 April 2029, and miss.', 'Tunguska event: the airburst over Siberia in 1908 that flattened 2,000 square km of forest.'],
    links: ['Near-Earth object', '99942 Apophis', 'Torino scale', 'NASA: the next close approaches = https://cneos.jpl.nasa.gov/ca/', `NASA: how many have been found = ${NASA}/science-research/planetary-science/planetary-defense/near-earth-asteroids/`],
  },
  'move-an-asteroid': {
    words: ['Kinetic impactor: a craft that pushes an asteroid by hitting it.', 'DART: the Double Asteroid Redirection Test, NASA’s trial of 26 September 2022.', 'Didymos and Dimorphos: the harmless asteroid and its small moon that DART hit.', 'Hera: Europe’s follow-up mission.', 'Ejecta: rock thrown out by the blow. Its kick added more push than the craft did.', 'Gravity tractor: a craft that hovers nearby, and tows a rock with its own faint pull.'],
    links: ['Asteroid impact avoidance', 'Double Asteroid Redirection Test', 'Hera (space mission)', 'DART’s measured result, in Nature = https://www.nature.com/articles/s41586-023-05878-z'],
  },
  'ice-ages': {
    words: ['Milankovitch cycles: the slow changes in the Earth’s path and lean, named after Milutin Milanković.', 'Eccentricity: how oval the orbit is. It changes over about 100,000 years.', 'Obliquity: the lean of the axis, which nods over 41,000 years.', 'Precession: the wobble of the axis. For the climate, it runs over about 23,000 years.', 'Glacial and interglacial: a cold spell with great ice sheets, and a mild one between. We live in an interglacial, the Holocene.', 'Ice–albedo feedback: ice reflects sunlight, which cools things more, which makes more ice.', 'Beringia: the land between Siberia and Alaska when the sea was low.'],
    links: ['Milankovitch cycles', 'Last Glacial Maximum', 'Ice–albedo feedback', 'NASA: Milankovitch cycles and climate = https://science.nasa.gov/science-research/earth-science/milankovitch-orbital-cycles-and-their-role-in-earths-climate/'],
  },
  'younger-dryas': {
    words: ['Younger Dryas: the cold snap itself, from about 12,900 to 11,700 years ago.', 'Dryas octopetala: mountain avens, the Arctic flower that it is named after.', 'Atlantic meridional overturning circulation (AMOC): the great current that carries warmth north. Meltwater may have weakened it.', 'Younger Dryas impact hypothesis: the disputed idea of a comet.', 'Ice core: a long rod of old ice. Its layers record the climate year by year.', 'Lake Agassiz: a vast lake of meltwater in North America, one possible source of the flood.'],
    links: ['Younger Dryas', 'Younger Dryas impact hypothesis', 'Atlantic meridional overturning circulation', 'Lake Agassiz'],
  },
  'solar-storms': {
    words: ['Coronal mass ejection (CME): the hurled cloud of gas and magnetism.', 'Solar flare: a sudden burst of light and X-rays from the Sun, often at the same time.', 'Geomagnetic storm: the shaking of the Earth’s magnetic field that follows.', 'Carrington Event: the strongest on record, in September 1859. Telegraph wires threw sparks.', 'Geomagnetically induced current: the current that a storm drives through power lines.', 'Space weather: the day-to-day conditions that the Sun makes out there.'],
    links: ['Coronal mass ejection', 'Carrington Event', 'March 1989 geomagnetic storm', 'NOAA: space weather now = https://www.swpc.noaa.gov/', 'GFZ: the Kp record used here = https://kp.gfz.de/en/data'],
  },
  stardust: {
    words: ['Iron-60: a radioactive kind of iron made in exploding stars. Half of it is gone in 2.6 million years.', 'Half-life: the time in which half of a radioactive substance decays.', 'Supernova: an exploding star.', 'Local Bubble: the hollow in the gas between the stars that we are passing through.', 'Scorpius–Centaurus association: the young family of stars that the explosions probably came from.', 'Interstellar medium: the thin gas and dust between the stars.'],
    links: ['Local Bubble', 'Near-Earth supernova', 'Iron-60 = https://en.wikipedia.org/wiki/Isotopes_of_iron', 'Zucker and others, 2022 = https://arxiv.org/abs/2201.05124', 'Wallner and others, 2021 = https://doi.org/10.1126/science.aax3972'],
  },
  'made-of': {
    words: ['Nucleosynthesis: the making of new elements.', 'Big Bang nucleosynthesis: the first few minutes, which made the hydrogen, most of the helium and a trace of lithium.', 'Element: a substance with only one kind of atom, such as carbon or iron.', 'Core-collapse supernova: the death of a heavy star, the source of most of your oxygen.', 'Type Ia supernova: an exploding white dwarf, the source of much of your iron.', 's-process and r-process: the slow and the rapid ways of building elements heavier than iron.'],
    links: ['Nucleosynthesis', 'Stellar nucleosynthesis', 'Composition of the human body', 'Kobayashi and others, 2020: The Origin of Elements = https://arxiv.org/abs/2008.04660'],
  },
  radio: {
    words: ['Radio bubble: the growing ball of space that our signals have reached.', 'Inverse-square law: twice as far, four times fainter.', 'Arecibo message: the picture in radio code that was sent toward the star cluster M13 in 1974.', 'METI: messaging extraterrestrial intelligence, as opposed to SETI, listening for it.', 'Wow! signal: a strong radio burst caught in 1977 that was never heard again.', 'Technosignature: any sign of technology that could be seen from afar.'],
    links: ['Arecibo message', 'Search for extraterrestrial intelligence', 'List of interstellar radio messages', 'SETI Institute = https://www.seti.org/'],
  },
};

export interface Word { term: string; meaning: string }
export interface Link { label: string; href: string; wikipedia: boolean }
const word = (s: string): Word => { const i = s.indexOf(': '); return { term: s.slice(0, i), meaning: s[i + 2]!.toUpperCase() + s.slice(i + 3) }; };
const link = (s: string): Link => {
  const i = s.lastIndexOf(' = '), href = i < 0 ? `https://en.wikipedia.org/wiki/${encodeURI(s.replaceAll(' ', '_'))}` : s.slice(i + 3);
  return { label: i < 0 ? s : s.slice(0, i), href, wikipedia: href.startsWith('https://en.wikipedia.org/') };
};
export const more = (id: string): { words: Word[]; links: Link[] } => ({ words: (RAW[id]?.words ?? []).map(word), links: (RAW[id]?.links ?? []).map(link) });
