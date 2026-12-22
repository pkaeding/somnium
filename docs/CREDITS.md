# Data and image credits
| What | Source | Licence |
|---|---|---|
| Star catalogue (`public/data/stars.bin`, `velocities.bin`, names) | [HYG database v4.1](https://github.com/astronexus/HYG-Database), David Nash | CC BY-SA 4.0 |
| Constellation figures (`catalog.json`) | [Stellarium](https://github.com/Stellarium/stellarium) "modern" sky culture | CC BY-SA 4.0 |
| Planet, Sun and Moon textures (`public/textures/2k_*`) | [Solar System Scope](https://www.solarsystemscope.com/textures/), based on NASA imagery | CC BY 4.0 |
| Precession of the pole (coefficients in `src/core/motion.ts`) | [Vondrák, Capitaine & Wallace 2011](https://doi.org/10.1051/0004-6361/201117274), A&A 534, A22 | published formula |
| Planetary positions | [astronomy-engine](https://github.com/cosinekitty/astronomy), Don Cross | MIT |

The files in `public/data` are derived from the first two rows and carry the same
CC BY-SA 4.0 licence. Changes made: reprojected, sorted, quantised and re-encoded.
