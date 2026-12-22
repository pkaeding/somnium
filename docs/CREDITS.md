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
- Galaxy distances: [Li et al. (2021)](https://arxiv.org/abs/2107.08029) for Andromeda (761 kpc; 2.5 million light-years used); [Breuval et al. (2023)](https://arxiv.org/abs/2304.00037) for M33 (modulus 24.622, 840 kpc); [McQuinn et al. (2016)](https://arxiv.org/abs/1606.04120) for M51 (8.58 Mpc; [later work](https://arxiv.org/abs/2305.13943) puts it closer).
- The Magellanic Clouds' magnitudes are visual (0.4 and 2.3). The often quoted 0.9 and 2.7 are blue magnitudes.

The Pleiades and Beehive stars are moved from their Hipparcos distances to the accepted ones when the catalogue loads (`fixClusters`).

The files in `public/data` are derived from the first two rows and carry the same
CC BY-SA 4.0 licence. Changes made: reprojected, sorted, quantised and re-encoded.
