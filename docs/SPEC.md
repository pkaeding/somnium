# Somnium: a dream of the night sky

## Goal
Build intuition for *why the night sky looks the way it does*. One continuous,
to-scale universe in the browser, from standing in a field on Earth out to a
view of the whole galaxy. Each question below has a guided interactive scene,
and you can break out into free flight from any of them.

The test of success is not "does it look good" but "can someone play with the
scene for two minutes and then explain the answer to somebody else".

## Principles
1. **One universe.** Every scene is a camera position, a time and some overlays
   in the same model. The stripe in the sky and the galaxy seen from outside
   come from the same density function, so zooming out *is* the explanation.
2. **Real data first.** Real ephemerides, real star catalogue, real textures.
   Anything modelled (galaxy structure, dust, meteoroids) is labelled as such.
3. **Never lie about scale silently.** True scale is the default. When bodies
   are enlarged, a badge says so and by how much.
4. **Scales to the hardware.** Usable on a small integrated GPU, richer on a
   discrete one. Quality steps down automatically.
5. **Private and offline.** No runtime network calls. Geolocation is opt-in,
   used only in the page, and never put in the URL.

## Acceptance criteria: the questions
Each gets a scene with an id (deep link `#scene=<id>`), a short plain answer,
at least one control that changes the thing being explained, a unit test of the
science behind it, and an e2e test that the scene loads and its control works.

| # | Question | Scene id | The thing you can play with |
|---|---|---|---|
| Q1 | Where are the objects in the solar system? | `solar-system` | Time, planet enlargement, jump to any body |
| Q2 | Are the planets' orbits on one plane? | `orbital-planes` | Edge-on view, inclination exaggeration, ecliptic plane |
| Q3 | How does a solar eclipse work? | `solar-eclipse` | Step between real eclipses, shadow cones, lunar tilt |
| Q4 | How does a lunar eclipse work? | `lunar-eclipse` | Same, plus the Moon seen from Earth |
| Q5 | Why do we only see one side of the Moon? | `moon-face` | Turn the Moon's spin off/on, view from Earth, libration |
| Q6 | Why different constellations at different times of year? | `seasons-sky` | Month slider at fixed local hour; view from space |
| Q7 | Why different ones at different times of night? | `night-sky` | Hour slider at fixed date; sky turning about the pole |
| Q8 | Are the Perseids in one place that we pass through yearly? | `perseids` | Date slider through the debris stream; radiant |
| Q9 | How would the sky look from Mars? | `sky-mars` | Time, look for Earth, same constellations |
| Q10 | ...from Pluto? | `sky-pluto` | Sun's brightness, fixed Charon |
| Q11 | ...from a planet orbiting another star? | `sky-exoplanet` | Choose the star; find the Sun; warped constellations |
| Q12 | How many of the stars we see are in the Milky Way? | `visible-stars` | Naked-eye limit slider with live counts |
| Q13 | Are they all in our neighbourhood? | `neighbourhood` | Distance shell with share of visible stars inside it |
| Q14 | What part of the galaxy is the cloudy stripe? | `milky-way-band` | Dust on/off, fly from the ground to outside the disc |
| Q15 | What else is cool to see? | `grand-tour` | Stops at real places across the galaxy |

### Beyond the first questions: how things move
Extra scenes, listed under their own heading (`q: null`), held to the same criteria.

| Question | Scene id | The thing you can play with |
|---|---|---|
| What if you lived on the Moon? | `dream` | Kepler’s Somnium: Earth hangs still and goes through phases, a day lasts a month, the edge sees earthrises and the far side sees no Earth |
| Why does the Moon change shape? | `moon-phases` | Day of the month, seen from above and from Earth; where Earth's shadow really is |
| Why do we have seasons? | `seasons` | Time of year, city, and a "what if" axis tilt |
| Why do planets sometimes go backwards? | `retrograde` | Days either side of a Mars opposition; earlier and later passes |
| Will Polaris always be the pole star? | `pole-star` | Year, 10,000 BC to AD 15,000 |
| Do the stars ever move? | `star-drift` | 100,000 years either way |
| How did anyone measure the universe without leaving home? | `how-we-know` | Four steps, each using the last: Earth by two shadows, the Moon from two cities, the Sun by the 1769 transit of Venus, light by Jupiter’s moon Io |
| How do we know how far away the stars are? | `parallax` | Exaggerate the yearly sway, or see it at its real size; seven stars; why it happens, from space |
| What are the moving lights that don't blink? | `satellites` | The next good pass of the Space Station, Tiangong or Hubble from your city; low satellites from space; GPS and the geostationary ring |
| Where did the Moon come from? | `moon-origin` | Our own giant-impact simulation, by heat or by origin; the close young Moon in the sky, with day and month lengths |
| Is the universe really getting bigger? | `expansion` | Map of 43,000 real galaxies that stretches about any chosen cluster; from inside; the evidence from 554 supernovae |
| What pictures did other people see in the stars? | `cultures` | The night sky with the figures of eight peoples, each from its own land; the same famous stars compared across all eight |
| What would the sky look like with different eyes? | `other-light` | Eight measured all-sky maps, radio to gamma rays, beside the sky by eye; the Milky Way unrolled in all eight |
| What did the asteroid do to Earth? | `chicxulub` | Earth 66 million years ago, the strike, the fallout, the dark; the crater drawn over your own city |
| Could an asteroid hit us again? | `asteroids` | 1,093 large near-Earth asteroids on their real orbits; Apophis passing in 2029; size against harm and odds |
| Why do ice ages come and go? | `ice-ages` | Ice sheets and dry sea floor on the globe; orbit, sunlight, ice and temperature graphs for up to 2 million years |
| Did a comet bring back the ice age? | `younger-dryas` | The Greenland temperature record, and the case for and against three causes. The impact idea is shown as disputed |
| Could a solar storm switch off the lights? | `solar-storms` | A cloud crossing from Sun to Earth at the pace of three real or typical storms; the ring of lights; storm days since 1932 |
| Has an exploding star ever touched Earth? | `stardust` | The bubble around us growing over 15 million years as the Sun drifts in, with the iron found in the Pacific below; a shell of any size to ask how close is too close |
| Are we really made of stardust? | `made-of` | A person in 6,000 dots streaming in from the kinds of star that made them; one element at a time, by weight or by count; bars for 17 elements |
| Could anyone out there hear us? | `radio` | The bubble of our first television signals growing past stars and mild worlds, year by year; 20 messages sent on purpose; the bubble against the whole galaxy |
| How do we know what stars are made of? | `starlight` | Measured light of ten stars split into colours, next to the lines of seven substances; hot to cool; sliding toward red when moving away |
| What would I see through a telescope? | `telescope` | Ten targets through eyes, binoculars and two telescopes, at true field of view; the middle at life size; as eye or camera; where and when to look |
| What are the northern lights? | `aurora` | Under the curtains in Tromsø; the ring from space; what your own city would need; as a camera or as eyes see it |
| Why is the night sky dark? | `dark-night` | See farther step by step through an endless, ageless universe until the sky is all star; then the real sky, and how far short it falls |
| If the Sun were a grapefruit, how far is the next star? | `light-year` | Walk past planets the size of seeds, then see the model on a map round your own city, with light creeping outward |
| Why do a sundial and a clock disagree? | `sundial` | A working dial for your city, the three reasons it differs from the clock, the Sun's figure of eight, and a pattern to print |
| What is under the ice of Europa and Enceladus? | `ocean-moons` | Cut both moons open, send a probe to the sea floor, and ride with Cassini through the spray |
| How do you photograph a black hole? | `earth-telescope` | Link dishes across the turning Earth and watch the picture come into focus from its pieces |
| What would it be like to live on Mars? | `mars-life` | Follow a day in Gale crater, two odd moons, and a year of 669 Martian days |
| How many other civilisations might be out there? | `how-many-neighbours` | Set your own guesses in Drake's sum and see the galaxy fill or empty |
| How do you get to the Moon? | `to-the-moon` | Ride with Apollo 11 there and back, then aim a shot of your own |
| Why are planets round, and asteroids lumpy? | `round-worlds` | Grow a rock until it turns into a ball, look at real worlds, then spin one until it bulges |
| What is the Sun doing right now? | `sun-now` | Watch spots come and go through 25 cycles, switch to ultraviolet, then cut the Sun open |
| Could we push an asteroid out of the way? | `move-an-asteroid` | Choose the rock, the craft and the warning, and see whether it misses. Includes the DART test |
| How did a small telescope move the Earth? | `galileo` | Look through Galileo's glass on his own nights, with his own words, then compare two schemes for Venus |
| Where does space begin? | `edge-of-space` | Climb from the ground to the Space Station, see the air cut through, and throw something into orbit |
| How do you weigh a planet? | `weigh-a-planet` | Slide a guess until a ring keeps step with a moon; then the Sun, then the black hole at the middle of the galaxy |
| What is dark matter? | `dark-matter` | A galaxy flies apart without it; see the halo, and two clusters after a crash |
| Why do stars twinkle? | `why-stars-twinkle` | Sirius low and high, and a star in a telescope with and without the air's blur |
| What did the night sky look like to the dinosaurs? | `dinosaur-sky` | Other stars over a herd, and the Sun's way round the galaxy |
| How can you measure the Earth with a stick? | `measure-the-earth` | Two shadows give the size; a third rules out a flat Earth; then use your own |
| Why is Io covered in volcanoes? | `why-io-erupts` | Three moons in a 1:2:4 beat, and Io stretched and heated each lap |
| How fast are you moving right now? | `how-fast-are-you-moving` | Against the Earth's middle, the Sun, the galaxy and the oldest light |
| Where did the planets come from? | `where-planets-came-from` | Grow planets from a disc, roll again, and compare with ours |
| What makes a rainbow? | `rainbow` | Lower the Sun to raise the bow, send light through a drop, and see the ring that ice makes |
| Where do you park a space telescope? | `where-to-park-a-telescope` | Webb's loop to scale, and a rock let go at each of the five places |
| How is a star born? | `how-stars-are-born` | A cloud falls in and breaks into stars, or is too warm to; then the Eagle Nebula |
| How do you find a planet nobody has seen? | `finding-a-hidden-planet` | Hunt for Neptune by its pull on Uranus, then weigh the case for Planet Nine |
| Why do astronauts float? | `why-astronauts-float` | Newton's cannon to scale: land, go round, or leave; then an aeroplane that falls on purpose |
| Why are some stars red and others blue? | `why-stars-have-colours` | Heat a star and watch its light shift, then see it in Orion |
| Can gravity bend light? | `light-bent-into-rings` | Slide a galaxy behind a heavy one: a ring, two pictures, or four; then the same from the side |
| Has anything come here from another star? | `visitors-from-other-stars` | The three known visitors, on their measured paths and real dates |
| What are Saturn's rings? | `saturns-rings` | Fly over them, break up a moon inside the limit, and watch them open and close from Earth |
| Why is Venus hotter than Mercury? | `why-venus-is-so-hot` | Take the air off four planets, or move them, and see what is left |
| Why do we have leap years? | `why-leap-years` | Seasons slide round a dial under three rules; six hours short each lap |
| How does a spacecraft know where it is? | `how-spacecraft-steer` | Name three stars by their gaps alone; time an echo from the Moon, Mars or Voyager 1 |
| What is Jupiter's Great Red Spot? | `jupiters-storms` | Specks blown by the measured winds, and a spot that shrinks with the years |
| What is passing through you right now? | `ghost-particles` | Neutrinos through the Earth by day and night, and a tank that catches one |
| What is the brightest thing there is? | `what-is-a-quasar` | Feed a black hole until its own light stops it; then find 3C 273 |
| How far from a star could we live? | `where-water-stays-wet` | The belt moves out as the Sun ages; then round a red dwarf and a white star |
| Why is Uranus lying down? | `uranus-on-its-side` | Stand at any latitude as 84 years go by; then knock an upright Uranus over |
| Where could you fall from the sky and walk away? | `landing-on-titan` | A drop race on three worlds, and wings that work on only one |
| Why does it take such a big rocket to lift so little? | `why-rockets-are-so-big` | Try for orbit in one piece, then drop stages; the Saturn V, burn by burn |
| How do we know how far away the galaxies are? | `stars-that-beat` | Set a star's beat to learn its brightness; then find the beat of Hubble's star |
| Why isn't Pluto a planet any more? | `is-pluto-a-planet` | Make Pluto heavier until it clears its path; count the planets year by year |
| Why does one star go dim every three days? | `the-star-that-winks` | Algol's two stars circle, and their real sizes draw the dip |
| What are the arms of a spiral galaxy? | `why-galaxies-have-arms` | Painted arms wind up and vanish; a jam of stars lasts |
| How far could you travel in one lifetime? | `could-we-reach-the-stars` | Two clocks on a ship that never stops pushing; then a race with real craft |
| Where does the Sun rise twice? | `mercurys-backwards-sun` | Mercury's three turns in two laps, from above and from the ground |
| What was the Star of Bethlehem? | `when-planets-meet` | Jupiter and Saturn meet in 7 BC, 1623, 2020 and 2040, in the sky and in space |
| Could the Sun turn into a black hole? | `squeeze-the-sun` | Squeeze the Sun or the Earth past the two last stops |
| What is in the middle of our galaxy? | `middle-of-the-galaxy` | Ten stars on their measured paths round Sagittarius A*, each weighing it |
| What keeps the Sun burning? | `why-the-sun-shines` | Protons that bounce and rarely join, and the three joins step by step |
| How many galaxies are there? | `how-many-galaxies` | The empty spot that Hubble stared at, and what came out of it |
| Is there a hidden pattern in the stars? | `pattern-in-the-stars` | Real stars sort themselves into the Hertzsprung–Russell diagram; the nearest ones against the ones we see |
| Has a star ever shone in broad daylight? | `guest-star-of-1054` | The supernova of July 1054 with the real Moon beside it, and the Crab Nebula growing since |
| What if all of history were one year? | `all-of-time-in-a-year` | The Cosmic Calendar as a ring: the year, December, the last day, the last minute |
| Did Mars once have seas? | `mars-seas` | NASA's real height map of Mars, filled to any level, frozen over or left to dry out |
| Why do galaxies come in different shapes? | `kinds-of-galaxies` | Seven kinds that turn into one another, and Hubble's tuning fork |
| How big is the universe? | `how-big-is-the-universe` | Step back from the Earth to the edge of sight, in rings of the right size |
| What happened in the first few minutes? | `first-three-minutes` | Protons and neutrons in a box, cooling into hydrogen and the first helium |
| What is the universe made of? | `what-the-universe-is-made-of` | 3,000 dots shared out between atoms, dark matter, light and dark energy, at any age |
| Are galaxies scattered evenly through space? | `the-cosmic-web` | A box of 32,768 lumps drawn by gravity into threads, knots and voids; and a thin slice of it |
| What shape is space? | `what-shape-is-space` | Bend a sheet like a ball or a saddle, and watch a triangle's corners and two beams of light |
| Where does the solar system end? | `where-the-solar-system-ends` | Step out past the Kuiper belt, the Sun's wind and Sedna to the Oort cloud |
| Does our galaxy eat other galaxies? | `galaxy-that-eats-galaxies` | A small galaxy pulled into a stream of stars over five billion years, worked out star by star |
| How big can a star get? | `how-big-can-stars-get` | A row of real stars to scale, from the Earth to one that would swallow Jupiter |
| What is the strongest magnet of all? | `strongest-magnet` | A magnetar, what its field would do to you at each distance, and a starquake |
| What is the brightest explosion of all? | `brightest-explosion` | A gamma-ray burst from the side and down the beam, and why we miss most of them |
| What is raining on us from space? | `rain-from-space` | Showers of particles set off by cosmic rays, and the muons that reach the ground |
| Where does gold come from? | `where-gold-comes-from` | The neutron star crash of 2017, and all the gold we have as a cube |
| What are the lighthouses of the sky? | `pulsars` | A spinning star whose beams may or may not cross Earth; hear five of them at true speed; the fourteen-pulsar map on the Voyager record |
| How will it all end? | `the-end` | One slider from today to a 1 with 106 zeros: the last stars, dead embers, black holes shrinking away, the dark |
| How did people cross oceans by the stars? | `star-sailing` | Sail from Tahiti to Hawaiʻi: the pole star, the Southern Cross, the star overhead, and the 32 houses of the star compass |
| What is the farthest thing we can see? | `oldest-light` | NASA’s map of the first light with a contrast slider; follow that light to us; watch its blotches grow into the web of galaxies |
| What if another planet hung in place of the Moon? | `what-if` | Stand in your city under Jupiter, Saturn, a nearer Moon, a second moon, or rings like Saturn’s |
| What was the sky doing on the day you were born? | `birthday` | Pick a date: that evening’s sky, the star whose light left then, how far you have travelled, your age on other planets |
| Has a day always been 24 hours? | `day-length` | Slide back 2.5 billion years as the Moon brakes Earth; one turn against one day on five planets; the Babylon eclipse that proves it |
| What happens when two black holes collide? | `ripples` | Two holes spiral together on a sheet of ripples; choose their masses, hear them, and see the real signal of 2015 stretch space at Earth |
| How do you fly faster without any fuel? | `slingshot` | Choose how close and on which side to pass Jupiter, arriving as Voyager 2 did; gain, lose or climb, and try to hit Saturn |
| How far have we sent anything? | `voyager` | Voyagers, Pioneers and New Horizons on their real paths; the journey; eleven planet passes and what each did to the speed; Voyager 1's look back at Earth |
| How do stars live and die? | `life` | Five weights of star from birth to white dwarf, neutron star or black hole; the Sun's future with the planets' orbits; five stars at the same age |
| How do we find planets we can’t see? | `hidden-worlds` | A planet crossing its star or tugging it about; choose the planet, the telescope and the time spent watching, and see if it stands out from the noise |
| What would you see if you fell into a black hole? | `black-hole` | A free fall past the horizon with the sky bent and shifted, to where physics stops; the same fall watched from afar; three sizes of hole |
| How far back in time are we looking? | `light-time` | Pick a year, see the stars whose light left then |
| Which way does a comet's tail point? | `comets` | Five real visits; days before and after rounding the Sun; from space and from the ground |
| Why does the sea rise and fall twice a day? | `tides` | Moon's and Sun's pull on or off, day of the month |
| How do planets, stars and black holes compare in size? | `sizes` | Slide from a neutron star to the largest black holes |
| Why does the Moon look so big when it rises? | `big-moon` | A hole-punch ring that always fits; step back and zoom in behind a house |
| What is just outside our galaxy? | `local-group` | How far out to look; 73 galaxies in families |
| Will our galaxy crash into Andromeda? | `collision` | One possible future played over 10 billion years, stars and all; 200 futures at once, about half ending in a merger |

## Architecture
TypeScript, Vite, three.js, `astronomy-engine`. No UI framework.

- `src/core/`: pure science. **Never imports three.js or touches the DOM.**
- `src/data/`: static tables (bodies, exoplanets, destinations).
- `src/render/`: three.js layers. Each layer exposes `update(frame)`.
- `src/scenes/`: declarative scene definitions, one file each.
- `src/ui/`: DOM panels.
- `scripts/`: builds `public/data` from raw catalogues (raw files not committed).

### Frames and units
- **World frame**: J2000 ecliptic, Sun at the origin, three.js Y-up.
  `world = (ecl.x, ecl.z, -ecl.y)`, right-handed. The ecliptic is the XZ plane.
- **Unit**: AU, held in JS doubles. Star attributes are parsecs in float32.
- **Camera-relative rendering**: the three.js camera never leaves the origin.
  Every object is placed at `worldPos - cameraPos`, subtracted in doubles.
- Logarithmic depth buffer for bodies; stars and galaxy ignore depth and draw first.
- Nearby stars you visit are drawn as spheres placed in doubles, since
  float32 parsecs is only good to about 0.02 AU at Alpha Centauri.

### Time
One `SimClock` (UTC ms + rate). All layers read it. Valid range 1600 to 2500;
outside that the ephemeris loses accuracy, so it is clamped.

Star positions have a separate offset, `StarCatalog.years`, which goes much
further. Star sprites, figures, names, picking and constellation centres all read
it. The pole star scene uses it too, and moves Earth's axis with a precession
model valid for 200,000 years. The clock does not move.

### Star rendering
Brightness is computed on the GPU from *absolute* magnitude and distance to the
camera, so the sky is right from anywhere. Stars with HYG's placeholder distance
(100000 pc) have no usable parallax: they stay fixed on the sky while near the
Sun, fade out as you leave, and are excluded from distance statistics.

### Galaxy model
Axisymmetric disc + bar/bulge + log-spiral arms + dust lane, in
galactocentric kpc. Sun at 8.2 kpc from the centre, 20 pc above the plane. The
same function exists in TypeScript (tests, point sampling) and GLSL (ray march);
a test holds the constants to a single source.

### Deep sky
Nebulae and galaxies are procedural shapes baked once into a 3D texture on the
GPU, a few slices per frame, the first time they are big enough to see, then ray
marched. Position, size, tilt and total brightness are real; the fine structure is
invented and the information panel says so. From afar each has the visibility its
magnitude and spread give it (`smudgeVisibility`); within a few radii the exposure
rises to that of a photograph (`closeness`). Globular clusters are points drawn from
a King (1962) profile with real absolute magnitudes. Galaxy arms always trail:
the receding side, the inclination and the turn on the sky fix the orientation.

### Black holes
Within 3000 Schwarzschild radii a full-screen pass integrates each pixel's light
path, stepping in the angle swept about the hole. The path lies in a plane, so it
can only cross the disc at known angles, and the baked galaxy cube map supplies the
bent sky. `core/blackhole.ts` holds the same step in TypeScript, tested against
the weak and strong field formulas. The disc is illustrative and labelled so.

### Test hook
`window.__somnium` exposes ready state, clock control, scene loading, camera
state, statistics and projected screen positions. Used only by e2e tests.

## Testing
- Unit tests check against *independent* facts: published eclipse times, JPL
  Horizons positions, the Perseid radiant, the Sun lying in Cassiopeia as seen
  from Alpha Centauri. Not against the library's own output.
- E2e runs every scene, fails on any console or shader error, and saves
  screenshots, which get looked at by eye.

## Performance
Target 60 fps on a discrete GPU and 30+ on an Intel UHD-class iGPU at 1080p.
Adaptive pixel ratio, three quality tiers. The galaxy is baked to a cubemap
while the camera is nearly still, and marched at low resolution when it moves.

## Out of scope
Spacecraft, ground-telescope planning accuracy, mobile-first layout.

## Backlog (once Q1-Q15 are solid)
More of the Local Group; the Moon illusion.
