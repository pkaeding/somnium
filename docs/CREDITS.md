# Data and image credits
| What | Source | Licence |
|---|---|---|
| Star catalogue (`public/data/stars.bin`, `velocities.bin`, names) | [HYG database v4.1](https://github.com/astronexus/HYG-Database), David Nash | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Constellation figures (`catalog.json`) | [Stellarium](https://github.com/Stellarium/stellarium) "modern" sky culture | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Planet, Sun and Moon textures (`public/textures/2k_*`) | [Solar System Scope](https://www.solarsystemscope.com/textures/), based on NASA imagery | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Precession of the pole (coefficients in `src/core/motion.ts`) | [Vondrák, Capitaine & Wallace 2011](https://doi.org/10.1051/0004-6361/201117274), A&A 534, A22 | published formula |
| Planetary positions | [astronomy-engine](https://github.com/cosinekitty/astronomy), Don Cross | MIT |

Deep-sky objects (`src/data/deepsky.ts`) are typed in from published values, checked against the infoboxes and references of their English Wikipedia articles, and against:
- Globular clusters: [Harris (1996), 2010 edition](https://physics.mcmaster.ca/~harris/mwgc.dat).
- Cygnus X-1: [Miller-Jones et al. (2021)](https://arxiv.org/abs/2102.09091).
- Galaxy tilts: [de Blok et al. (2008)](https://arxiv.org/abs/0810.2100) for M81; [Iye et al. (2019)](https://arxiv.org/abs/1910.10926) for Andromeda; [Kam et al. (2017)](https://arxiv.org/abs/1706.04248) for M33. Which way the arms wind was checked by eye against DSS2 and GALEX survey images.
- Sagittarius A*: 4.15 million Suns at 8.2 kpc, after the GRAVITY collaboration.
- Small galaxies of the Local Group (`src/data/localrows.ts`): [McConnachie (2012)](https://arxiv.org/abs/1204.1562), tables 1 to 3, extracted by script. Every row was checked: magnitude minus distance modulus gives the printed absolute magnitude.
- More tilts: [Colombo et al. (2014)](https://arxiv.org/abs/1401.3759) for the Whirlpool (173 and 22 degrees); the Large Magellanic Cloud (329 and 26) is within the 3 degree uncertainty of a [2025 Gaia and SDSS study](https://arxiv.org/abs/2501.04616) (327 and 24).
- Star sizes: Pollux is 8.97 Suns wide (Baines et al. 2025, quoted in [this 2026 TESS study](https://arxiv.org/abs/2602.22472)). Rigel's angular width is 2.76 milliarcseconds ([Chesneau et al. 2014](https://arxiv.org/abs/1405.0907)); at 264 parsecs that is 78 Suns, but its distance is uncertain.
- Moon colour near the horizon: airmass from Kasten and Young (1989), with typical clear-air losses.
- Solar storms: Kp index and solar radio flux file of [GFZ Potsdam](https://kp.gfz.de/en/data), Matzka et al. (2021), [doi:10.5880/Kp.0001](https://doi.org/10.5880/Kp.0001), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), counted by year here; the radio flux is from the Dominion Radio Astrophysical Observatory, Canada. The 17.5 hours of 1859 is from Cliver and Dietrich (2013). The travel time given for May 2024 is rounded from the dates of leaving and arrival.
- Is anybody out there: planets from the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/) composite table, fetched 22 December 2026, with the distances of Luyten b and Gliese 725 B c taken from our star catalogue instead. Dates and targets of messages from the [Wikipedia list](https://en.wikipedia.org/wiki/List_of_interstellar_radio_messages); arrival is the date sent plus our distance. The number of stars passed is scaled from the [Gaia Catalogue of Nearby Stars](https://arxiv.org/abs/2012.02061). Noticing distances: phone masts and the Arecibo radar from [Sheikh et al. (2025)](https://www.sci.news/astronomy/seti-distance-13637.html), airport radar from a [2025 study of radar leakage](https://www.sci.news/astronomy/civilian-military-radar-leakage-alien-civilizations-14055.html). The start of regular television in London, November 1936, is entered from memory.
- What you are made of: which stars made each element from [Kobayashi, Karakas and Lugaro (2020)](https://arxiv.org/abs/2008.04660), ApJ 900, 179. Values printed there are used as they stand, the rest are measured from its figure of the periodic table at the age when the Sun formed. All hydrogen is counted as Big Bang. That model makes too little gold, so for gold and iodine we use the usual split of about 95% rare blasts, entered from memory. Amounts in the body follow the table in [Wikipedia](https://en.wikipedia.org/wiki/Composition_of_the_human_body) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)).
- Exploded stars: paths of the young star families, and the size and age of the bubble, from [Zucker et al. (2022)](https://arxiv.org/abs/2201.05124), Nature 601, 334, tables and best-fit formula. Iron-60 measured by [Wallner et al. (2021)](https://doi.org/10.1126/science.aax3972), Science 372, 742; values read off a graph in [Ertel et al. (2023)](https://arxiv.org/abs/2206.06464), good to about 0.03 either way. Danger distances after [Thomas and Yelland (2023)](https://arxiv.org/abs/2301.05757) and the older studies they cite. The iron's half-life (2.6 million years), the distance of IK Pegasi (154 light-years) and the brightness of a typical explosion (absolute magnitude -17) are standard values entered from memory.
- Asteroids: orbits from the [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html) and the path of Apophis from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), fetched 22 December 2026. Shares found are rounded from [NASA's counts](https://science.nasa.gov/science-research/planetary-science/planetary-defense/near-earth-asteroids/). How often each size hits, and crater widths, are round estimates of ours in line with common published ones.
- Earth's past, prepared by `scripts/old-earth/build.mjs`:
  - Ice and land 21,000 years ago: Shao et al. (2024), [doi:10.5281/zenodo.14506525](https://doi.org/10.5281/zenodo.14506525), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reduced and smoothed here.
  - Land 66 million years ago, and today's coastlines: Merdith et al. (2021) plate model, [doi:10.5281/zenodo.4485738](https://doi.org/10.5281/zenodo.4485738), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), through the [GPlates Web Service](https://gws.gplates.org/).
  - Earth's orbit: La2004, Laskar et al. (2004), A&A 428, 261, from IMCCE, Paris Observatory. June sunlight is worked out from it here.
  - Ice volume: LR04 stack, Lisiecki and Raymo (2005), Paleoceanography 20, PA1003, from NOAA.
  - Antarctic temperature: EPICA Dome C, Jouzel et al. (2007), Science 317, 793, from NOAA.
  - Greenland temperature: GISP2, Alley (2000), Quaternary Science Reviews 19, 213, after Cuffey and Clow (1997), from NOAA.
  - Impact: Collins et al. (2020), Nature Communications 11, 1480 (angle and direction); Senel et al. (2023), Nature Geoscience 16, 1033 (dark and cold); Morgan et al. (2022), Nature Reviews Earth & Environment 3, 338.
  - Younger Dryas: Holliday et al. (2023), Earth-Science Reviews 247, against an impact; the reply by Sweatman et al. (2024) for it; Petaev et al. (2013), PNAS 110, 12917 (platinum); Reinig et al. (2021), Nature 595, 66 (Laacher See); Renssen et al. (2015), Nature Geoscience 8, 946 (several causes together).
- The sky in other light: maps cut by the [hips2fits service](https://alasky.cds.unistra.fr/hips-image-services/hips2fits) of CDS, Strasbourg, then coloured by `scripts/sky/build.py`.
  - Radio 408 MHz: Haslam et al. (1982), reprocessed by Remazeilles et al. (2015), from NASA LAMBDA.
  - Hydrogen: HI4PI Collaboration (2016), A&A 594, A116.
  - Microwaves: WMAP nine-year V band, Bennett et al. (2013), from NASA LAMBDA.
  - Far infrared, 100 micrometres: IRAS, reprocessed as IRIS by Miville-Deschenes and Lagache (2005); map by IRAP/CADE.
  - Near infrared: 2MASS, University of Massachusetts and IPAC/Caltech, Skrutskie et al. (2006).
  - Visible: ESA/Gaia/DPAC, Gaia DR3.
  - X-rays: ROSAT all-sky survey, MPE, Voges et al. (1999); maps by IRAP/CADE. Divided by watching time here.
  - Gamma rays: Fermi LAT, Atwood et al. (2009), from NASA HEASARC SkyView.
- How the Moon was made: our own simulation (`scripts/giant-impact/`), with the usual starting point of [Canup and Asphaug (2001)](https://www.nature.com/articles/35089010) and Tillotson equations of state. The basalt constants match [Benz and Asphaug (1999)](https://www.aanda.org/articles/aa/full_html/2016/06/aa28060-15/T1.html) as tabulated there. The iron ones, attributed to Melosh (1989), were entered from memory and have not been checked. Day and month lengths follow from keeping the total spin of Earth and Moon the same, without the Sun's part.
- Expanding universe: galaxies from the 2MASS Redshift Survey, Huchra et al. (2012), ApJS 199, 26, through [VizieR](https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=J/ApJS/199/26). Exploding stars from [Pantheon+](https://github.com/PantheonPlusSH0ES/DataRelease), Scolnic et al. (2022). Our own motion, 369.8 km/s, from Planck (2018).
- Starlight: A. J. Pickles (1998), PASP 110, 863, a [library of measured star spectra](https://archive.stsci.edu/hlsps/reference-atlases/cdbs/grid/pickles/), from STScI. Ten of its 131 types, 310 to 760 nm. Laboratory wavelengths are the standard values in air.
- Telescope views: typical instruments, not particular models. True field is the eyepiece's 52 degrees divided by the power. Light gathered is the lens area against a 7 mm pupil, and the faintest star follows from that, starting at magnitude 6.5 by eye. Saturn's main rings end 136,775 km from its centre.
- Northern lights: the ring's edge at 66 degrees magnetic latitude, 2 degrees lower per activity level ([NOAA](https://www.swpc.noaa.gov/content/tips-viewing-aurora-old)); magnetic pole from [NOAA NCEI](https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles); lopsidedness found by tracing field lines through [IGRF-14](https://www.ncei.noaa.gov/products/international-geomagnetic-reference-field). Our tracing gives Tromsø 67.2 degrees; [EISCAT](https://www.isee.nagoya-u.ac.jp/~eiscat/data/map.html) publishes 66.7. That the lights can be seen about 9 degrees beyond the edge is our rounded assumption.
- Spacecraft paths: [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), fetched 22 December 2026, thinned by script; planet passes are stored relative to the planet. Tests compare with samples left out of the table.
- Satellite orbits: [CelesTrak](https://celestrak.org) element sets (groups visual, gps-ops and geo), fetched 22 December 2026. Our simple orbit model is tested against positions from the standard SGP4 code (satellite.js 7.2): within 1.5 degrees after 10 days. Brightness is a rough guess: -1.8 for the Space Station, 0 for Tiangong, 2.2 for Hubble and 4 for the rest, at 1,000 km.
- Lives of stars: [MIST](https://waps.cfa.harvard.edu/MIST/) v1.2 tracks, solar composition, no spin ([Choi et al. 2016](https://arxiv.org/abs/1604.08592), [Dotter 2016](https://arxiv.org/abs/1601.05144)), thinned by script. The model Sun is about 10% brighter than the real one at today's age. Its largest size is 352 Suns, in brief pulses; [Schröder and Smith (2008)](https://arxiv.org/abs/0801.4031) get 256, at an earlier stage. Speeds of the shed gas (25 km/s) and of supernova wreckage (6,000 km/s, slowing after 300 years) are round typical values.
- Comet orbits: [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), osculating elements at closest approach. Tests compare against separately fetched JPL positions.
- Galaxy distances: [Li et al. (2021)](https://arxiv.org/abs/2107.08029) for Andromeda (761 kpc; 2.5 million light-years used); [Breuval et al. (2023)](https://arxiv.org/abs/2304.00037) for M33 (modulus 24.622, 840 kpc); [McQuinn et al. (2016)](https://arxiv.org/abs/1606.04120) for M51 (8.58 Mpc; [later work](https://arxiv.org/abs/2305.13943) puts it closer).
- The Magellanic Clouds' magnitudes are visual (0.4 and 2.2, from McConnachie). The often quoted 0.9 and 2.7 are blue magnitudes.

The Pleiades and Beehive stars are moved from their Hipparcos distances to the accepted ones when the catalogue loads (`fixClusters`).

The star files in `public/data` (`stars.bin`, `velocities.bin`, `catalog.json`) are derived from the first two rows and carry the same
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) licence. Changes made: reprojected, sorted, quantised and re-encoded.

## Software
- [three.js](https://threejs.org/) draws the scenes. Copyright © 2010-2026 three.js authors. MIT licence.
- [astronomy-engine](https://github.com/cosinekitty/astronomy) places the planets. Copyright © 2019-2023 Don Cross. MIT licence.

The MIT licence, for both:

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
