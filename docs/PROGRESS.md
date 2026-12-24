# Progress
Working notes so a fresh context can pick up. Newest state first.

## How to work here
- `~/.claude/skills/usage-gate/scripts/usage_gate.py --max-percent 90` before big tasks. On exit 10: commit, update this file, run `sleep <sleep_seconds>` as a background command, then continue.
- Every code commit includes a `prompts/` entry (hook enforces it). Never edit old entries.
- User said: go wild until told to stop. Do not stop to ask.

## Done
- Q1-Q15 scenes, all with unit + e2e tests. 741 unit tests (6 s), 182 browser tests (about 8 min; `?res=0.5` draws the sky at half resolution, `open('', true)` for tests that measure pixels).
- How big is a light-year? (`core/grapefruit.ts`, `scenes/grapefruit.ts`). One scale for sizes and distances; one metre of the model is 1e6 km on the stage. The map view uses the city in the time bar.
- Shadows and sundials (`core/sundial.ts`, `render/sundial.ts`, `scenes/sundial.ts`). The shadow is worked out, not rendered. Cities now have a time zone (`tz`). The paper pattern is an SVG made in the page. Within 15° of the equator the dial has a raised edge, and there is no pattern.
- Oceans under the ice (`core/oceans.ts`, `render/oceans.ts`, `scenes/oceans.ts`). South is up on Enceladus so that the spray rises.
- An Earth-sized telescope (`core/earthscope.ts`, `scenes/earthscope.ts`). `Imager` really rebuilds the picture from the pieces, a round a frame. The source is a made-up ring of the measured size.
- Living on Mars (`core/marslife.ts`, `scenes/marslife.ts`). Mars dates and seasons after Allison and McEwen, checked against the sky model. The Phobos close-up is an inset, and goes dark in Mars's shadow.
- How many neighbours (`core/drake.ts`, `scenes/drake.ts`). Four sliders, dots on the galaxy, and a ring at the even-chance distance of the nearest.
- To the Moon (`core/apollo.ts`, `scenes/apollo.ts`). `leg` shoots backwards or forwards from low Moon orbit until it meets the Earth at the logged time and height. `shoot` is the visitor's own shot. New menu section, Journeys.
- Why worlds are round (`core/roundness.ts`, `render/rock.ts`, `scenes/roundness.ts`). `RockLayer` draws one world from lump to ball; squash is Maclaurin's.
- The Sun now (`core/suncycle.ts`, `render/sunface.ts`, `scenes/sunnow.ts`). Real highs and lows of 25 cycles; invented spots, the same ones each time. The cutaway is worked out per pixel.
- Moving an asteroid (`core/deflect.ts`, `scenes/deflect.ts`). Two real Kepler paths compared, then a flyby bent by Earth. `RockLayer` now draws several rocks.
- What Galileo saw (`core/galileo.ts`, `scenes/galileo.ts`). A test checks the moons against his notes, night by night.
- Where space begins (`core/edge.ts`, `render/airview.ts`, `scenes/edge.ts`). Standard atmosphere, one-bounce scattering for the climb, and a side view to scale.
- How to weigh a planet (`core/weigh.ts`, `scenes/weigh.ts`). Every moon in the table gives its planet's weight to 2%.
- Dark matter (`core/darkmatter.ts`, `render/motes.ts`, `scenes/darkmatter.ts`). A model galaxy fitted to measured speeds; each star is moved by the pull.
- Why stars twinkle (`core/seeing.ts`, `render/seeing.ts`, `scenes/twinkle.ts`). Star images worked out from wrinkled air by Fourier transform.
- The dinosaurs' night sky (`core/dinosky.ts`, `render/dinos.ts`, `scenes/dinosky.ts`). Invented stars, real ages, day length and Moon distance.
- Measuring the Earth (`core/eratosthenes.ts`, `scenes/eratosthenes.ts`). The flat rival is fitted to two sticks, then fails on the third.
- The moon that erupts (`core/io.ts`, `scenes/io.ts`). The 1:2:4 beat is tested against the real positions of the moons.
- How fast are you moving? (`core/moving.ts`, `scenes/moving.ts`). Real directions; the coils are squeezed along their length.
- Where planets came from (`core/accrete.ts`, `scenes/accrete.ts`). A toy model with rules of thumb; same roll, same planets.
- Spinning stars (`core/pulsars.ts`, `render/pulsar.ts`, `scenes/pulsars.ts`). Sounds are made from each star’s measured beat. The Voyager map uses the engraved numbers.
- How it all ends (`core/ending.ts`, `render/ending.ts`, `scenes/ending.ts`). The slider gives each chapter equal room; `logAt` and `placeOf` convert.
- Sailing by the stars (`core/sailing.ts`, `scenes/sailing.ts`). `engine.surface.sea` gives dark water in place of land.
- Why the night is dark (`core/darknight.ts`, `render/darknight.ts`, `scenes/darknight.ts`). Stars are true discs, drawn far to near.
- Phones and access. `Engine.sideways` and `Engine.roomy` choose the layout and match the limits in `style.css`. `Engine.calm` is set when someone asks their computer for less movement. `e2e/access.spec.ts` runs the axe checker, a keyboard-only visit and panel overlap checks. The panel is not a live region; `App.say` is what screen readers hear.
- Your birthday sky (`core/birthday.ts`, `scenes/birthday.ts`). The date is never stored or put in the address. A copied link does carry it, and says so (`linkNote`). New control type: `date`.
- If the sky were different (`core/whatif.ts`, `render/whatif.ts`, `scenes/whatif.ts`). `makeRings` and `placeRings` in `render/bodies.ts` now serve Saturn and anything else, and average the ringlets that share a pixel.
- The oldest light (`core/seeds.ts`, `render/web.ts`, `scenes/oldest.ts`). The sky is NASA’s measured map (`scripts/sky/oldest.py`). The growing web moves points by first-order theory in the vertex shader, so any age is instant.
- The lengthening day (`core/daylength.ts`, `render/stage.ts`, `scenes/daylength.ts`). `StageLayer` sets out any planets as a diagram: give it `balls`. A scene with `perView: true` gets its controls built afresh for each view.
- The list of scenes is in seven folding sections, one open at a time, set by `SECTIONS` in `scenes/index.ts`. Every scene must be in exactly one.
- Ripples in space (`core/ripples.ts`, `render/ripples.ts`, `ui/play.ts`, `scenes/ripples.ts`). The approach is the standard first-order inspiral, then the merged hole’s own note. The Earth view shows and plays the real 2015 recording. Sound only ever starts from a click.
- Stealing speed (`core/sling.ts`, `scenes/sling.ts`). Aim past Jupiter from Voyager 2’s real approach. Jupiter alone pulls during the pass and the Sun alone afterwards; Voyager’s own aim then reaches Saturn within 0.05 AU, which the tests check.
- Finding hidden worlds (`core/hunt.ts`, `render/hunt.ts`, `ui/readings.ts`, `scenes/hunt.ts`). Dips and wobbles from real sizes, masses and orbits; “found” follows Kepler’s rule of three crossings and 7.1 times the noise. The noise is simulated and the page says so.
- Kepler’s dream (`core/dream.ts`, `scenes/dream.ts`). Living on the Moon: Earth’s height, phases and the month-long day come from the same ephemeris and Moon rotation as everything else. `Row.range` in `ui/record.ts` fixes a curve’s scale, so a small wander looks small.
- How do we know (`core/ladder.ts`, `ui/twoviews.ts`, `scenes/ladder.ts`). Each distance is really solved from the sight lines, not read from the ephemeris; Io’s lateness is the one figure worked backwards from the known answer, and the page says so.
- Falling into a black hole (`core/fall.ts`, `scenes/fall.ts`; `falling` and `turn` on `BlackHoleLayer`). The faller’s light rays start differently but follow the same path equation, so the shader works inside the horizon. The picture is always Sagittarius A*, since all non-spinning holes look alike at the same number of radii; only the clocks, distances and pull change with mass.
- Other people’s skies (`core/cultures.ts`, `data/cultures.ts`, `scenes/cultures.ts`, `scripts/build-cultures.mjs`). `ConstellationLayer.use(figures)` swaps the figure set. Only sky cultures licensed CC BY-SA are used; the Arabic sets (no changes allowed) and the GPL ones are left out on purpose.
- The next big collision (`core/collision.ts`, `core/tidal.ts`, `render/collision.ts`, `ui/futures.ts`, `scenes/collision.ts`). Orbits follow Sawala et al. (2025); the unit tests hold them to that paper's odds and times, with and without the two smaller galaxies. The stars are weightless specks, so a merged galaxy looks rougher than a full simulation would. `LineLayer` now draws lines at any distance; before, any past about 100 light-years were cut off.
- Is anybody out there (`core/radio.ts`, `render/marks.ts`, `scenes/radio.ts`, `data/radio.ts`, `scripts/build-radio.mjs`). `MarkLayer` is a general list of dots and rings any scene can fill. Two planet distances in the NASA table were wrong and are replaced from the star catalogue. The planet list is a snapshot of 22 December 2026.
- What you are made of (`core/made.ts`, `render/made.ts`, `scenes/made.ts`, `ui/shares.ts`): a person in 6,000 dots, reusing the star and gas shell drawings of the life scene. Shares read off a published figure with a script, except iodine and gold.
- Exploded stars (`core/stardust.ts`, `render/bubble.ts`, `scenes/stardust.ts`, `data/bubble.ts`): the Local Bubble from published tables, with the iron-60 record. The bubble is a sphere; the measured, ragged surface (doi:10.7910/DVN/INB1RB) could replace it if its licence allows, but the Harvard Dataverse was down on 22 December 2026. The explosions are evenly spaced, not dated.
- Storms from the Sun (`core/storms.ts`, `render/storm.ts`, `scenes/storms.ts`, `data/storms.ts`, `scripts/build-storms.mjs`). The cloud moves at one average speed; real ones slow down on the way.
- Asteroids near us (`core/asteroids.ts`, `render/asteroids.ts`, `scenes/asteroids.ts`, `scripts/build-asteroids.mjs`). Plain ellipses, so positions drift over decades. Apophis follows JPL's own path for 12 to 15 April 2029.
- Credits panel, made from `docs/CREDITS.md` at build time (`core/markdown.ts`, `ui/credits.ts`). GitHub Pages workflow in `.github/workflows/pages.yml`; tried locally under a sub-path, never yet on GitHub.
- Space and life on Earth, a new group in the list: `chicxulub`, `ice-ages`, `younger-dryas` (`core/chicxulub.ts`, `core/iceage.ts`, `render/oldearth.ts`, `ui/record.ts`, `scenes/earthview.ts`, `scripts/old-earth/build.mjs`). Limits: the dinosaur-age land is today's coastlines moved, not the shores of the time; ice between now and its peak is sketched from the total; the course of the impact winter is a smooth curve through published estimates.
- The sky in other light (`data/skylight.ts`, `render/skylight.ts`, `core/skylight.ts`, `ui/strips.ts`, `scenes/skylight.ts`, `scripts/sky/build.py`). Pictures are 2048 wide (0.18 degrees a pixel), so they blur when zoomed in. 2.9 MB in all, each loaded when chosen.
- How the Moon was made (`scripts/giant-impact/`, `core/origin.ts`, `render/impact.ts`, `scenes/origin.ts`). Our own SPH run: 14,000 particles, 24 h, Theia 0.13 Earths at 46 degrees, touching at 9.4 km/s. Ends with 1.81 Moon masses in orbit, no iron, 80% Theia. Spin exact, energy drifts 1.5%. Too coarse to trust in detail, such as the clump that forms. Took about 11 minutes on 3 cores. The 4 MB file (3 MB sent) loads only when visited.
- The expanding universe (`core/expansion.ts`, `render/expansion.ts`, `scenes/expansion.ts`, `ui/hubble.ts`, `scripts/build-galaxies.mjs`). The survey (340 KB) loads only when visited. Map distances come from speed at 70 km/s per megaparsec, so clusters are streaked. The stretch is uniform: clusters stretch too, though real ones would not. Charts beside the sky share `app.chart()`.
- What stars are made of (`data/spectra.ts`, `core/spectrum.ts`, `ui/spectrum.ts`, `scenes/starlight.ts`). Atlas averages by star type, not each named star's own spectrum. Gaps are deepened in the strip, not in the curve.
- Through a telescope (`core/telescope.ts`, `scenes/telescope.ts`). True fields of view and light grasp; the `reach` option sets the faintest star shown. Left out: blur from the air, stars fainter than the catalogue, flipped images. "Life size" assumes a typical screen at arm's length. How dim nebulae look to the eye is judged, not calculated.
- Northern lights (`core/aurora.ts`, `render/aurora.ts`, `scenes/aurora.ts`). Ring position follows NOAA's rule and a correction table traced through IGRF-14; curtain shapes are invented.
- The way out (`core/probes.ts`, `data/probepaths.ts`, `scenes/voyager.ts`): drawn with the shared line layer, no layer of its own.
- Satellites (`core/satellites.ts`, `data/satellites.ts`, `render/satellites.ts`, `scenes/satellites.ts`). Orbits are a snapshot of 22 December 2026, so pass times go stale; the card says so. To refresh: download the three CelesTrak groups again and rebuild the data file.
- The life of a star (`core/life.ts`, `data/startracks.ts`, `render/life.ts`, `scenes/life.ts`): real model tracks up to the end of the star; explosion, neutron star, black hole and gas clouds are simple formulas and drawings.
- Measuring the stars (`core/parallax.ts`, `scenes/parallax.ts`), using the `sway` option.
- Comets (`core/comets.ts`, `render/comet.ts`, `scenes/comets.ts`): five visits, JPL orbits, dust followed grain by grain.
- Big rising Moon (`core/moonlook.ts`, `render/skyline.ts`, `scenes/moonrise.ts`). Globes seen from the ground on Earth now redden near the horizon.
- Local Group (`data/localrows.ts` generated from McConnachie 2012, `data/localgroup.ts`, `render/localgroup.ts`, `scenes/localgroup.ts`).
- Tides scene (`core/tides.ts`, `scenes/tides.ts`): equilibrium tide only, and the text says so.
- Size line-up scene (`core/lineup.ts`, `render/lineup.ts`, `scenes/sizes.ts`).
- Search box (`core/find.ts`, `ui/search.ts`) and exact-view links (`core/link.ts`).
- 26 deep-sky objects, two black holes with real light bending, 15-stop tour (`data/deepsky.ts`, `render/deepsky.ts`, `render/blackhole.ts`).
- Motion scenes: Moon phases, seasons, retrograde, pole star, star drift, light time (`src/scenes/motion.ts`, `src/render/lines.ts`).
- Contact-sheet review of every view at 1280x800 and a phone check.

## Known limits
- This machine's headless browser renders in software. Frame rates here mean nothing; the real iGPU has not been measured.
- Eclipse shadows are off whenever bodies are enlarged (by design).
- Phases of Phobos, Deimos, Titan and all exoplanets are arbitrary; periods and distances are real.
- Nebulae and clusters have no motion data, so they are hidden whenever the star clock is off today.
- 47 Tucanae is drawn about 60% of its true half-light size (King 1962 formula).
- quality=high was checked at 480x300, plus one full-size view (life of a star): too slow for software rendering. The newest scenes were checked at medium and on a phone-sized screen.
- Line-up star radii: Rigel's depends on an uncertain distance; Betelgeuse, Arcturus and VY CMa were matched to secondary lists only.

- When running the browser suite through a pipe, use `set -o pipefail`: without it a failing run once looked like a pass and was committed (80d1916; the failure was a test that did not wait for the camera).

## Next
- The user ran it on their own machine: smooth. Exact frame rates still not measured.
- Ideas for the same group: none left on the list.
- Three more scenes (`core/sorted.ts`, `core/guest.ts`, `core/oneyear.ts`, same-named scenes). The star chart leaves out stars whose colour the catalogue builder guessed from their type: they drew false upright lines.
- Four scenes on extremes (`core/giants.ts`, `core/magnet.ts`, `core/bang.ts`, `core/rain.ts`, same-named scenes). That fills the section at 12; only "The solar system" and "Other worlds" have a place left.
- The lost seas of Mars (`core/marssea.ts`, `render/marssea.ts`, `scenes/marssea.ts`, `scripts/build-mars.mjs`): a 106 KB height picture, loaded only for this scene. "Galaxies and beyond" is now two sections, "Galaxies" and "The whole universe", with six scenes each, so there is room again.
- Four scenes on galaxies and the universe (`core/kinds.ts`, `core/scales.ts`, `core/minutes.ts`, `core/recipe.ts`, same-named scenes). "Galaxies" has 7 scenes and "The whole universe" 9.
- The solar system's edge (`core/fringe.ts`) and the galaxy that eats (`core/feast.ts`, 2,600 stars followed for five billion years when the scene opens). "The solar system" is now full.
- The cosmic web (`core/web.ts`, a small particle-mesh simulation run when the scene first opens) and the shape of space (`core/bend.ts`, exact geometry on curved sheets). Places left: 4 in "Galaxies", 1 in "The whole universe". Paused here at the user's request.
