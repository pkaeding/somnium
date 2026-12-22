# Data and image credits
| What | Source | Licence |
|---|---|---|
| Star catalogue (`public/data/stars.bin`, `velocities.bin`, names) | [HYG database v4.1](https://github.com/astronexus/HYG-Database), David Nash | CC BY-SA 4.0 |
| Constellation figures (`catalog.json`) | [Stellarium](https://github.com/Stellarium/stellarium) "modern" sky culture | CC BY-SA 4.0 |
| Planet, Sun and Moon textures (`public/textures/2k_*`) | [Solar System Scope](https://www.solarsystemscope.com/textures/), based on NASA imagery | CC BY 4.0 |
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
- Comet orbits: [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/), osculating elements at closest approach. Tests compare against separately fetched JPL positions.
- Galaxy distances: [Li et al. (2021)](https://arxiv.org/abs/2107.08029) for Andromeda (761 kpc; 2.5 million light-years used); [Breuval et al. (2023)](https://arxiv.org/abs/2304.00037) for M33 (modulus 24.622, 840 kpc); [McQuinn et al. (2016)](https://arxiv.org/abs/1606.04120) for M51 (8.58 Mpc; [later work](https://arxiv.org/abs/2305.13943) puts it closer).
- The Magellanic Clouds' magnitudes are visual (0.4 and 2.2, from McConnachie). The often quoted 0.9 and 2.7 are blue magnitudes.

The Pleiades and Beehive stars are moved from their Hipparcos distances to the accepted ones when the catalogue loads (`fixClusters`).

The files in `public/data` are derived from the first two rows and carry the same
CC BY-SA 4.0 licence. Changes made: reprojected, sorted, quantised and re-encoded.
