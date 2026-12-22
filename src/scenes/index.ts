import { asteroids } from './asteroids';
import { solarStorms } from './storms';
import { chicxulub } from './chicxulub';
import { coldSnap, iceAges } from './iceage';
import { comets } from './comets';
import { localGroup } from './localgroup';
import { skylight } from './skylight';
import { origin } from './origin';
import { stardust } from './stardust';
import { madeOf } from './made';
import { collision } from './collision';
import { radio } from './radio';
import { cultures } from './cultures';
import { dream } from './dream';
import { fallIn } from './fall';
import { hunt } from './hunt';
import { ladder } from './ladder';
import { ripples } from './ripples';
import { sling } from './sling';
import { expansion } from './expansion';
import { starlight } from './starlight';
import { telescope } from './telescope';
import { aurora } from './aurora';
import { voyager } from './voyager';
import { satellites } from './satellites';
import { life } from './life';
import { parallax } from './parallax';
import { moonrise } from './moonrise';
import { grandTour, milkyWayBand, neighbourhood, visibleStars } from './galaxy';
import { lightTime, moonPhases, poleStarScene, retrograde, seasons, starDrift } from './motion';
import { nightSky, perseids, seasonsSky, skyExoplanet, skyMars, skyPluto } from './sky';
import { lunarEclipse, moonFace, orbitalPlanes, solarEclipse, solarSystem } from './solar';
import { sizes } from './sizes';
import { tides } from './tides';
import type { SceneDef } from './types';

export const SCENES: readonly SceneDef[] = [
  solarSystem, orbitalPlanes, solarEclipse, lunarEclipse, moonFace, seasonsSky, nightSky, perseids,
  skyMars, skyPluto, skyExoplanet, visibleStars, neighbourhood, milkyWayBand, grandTour,
  dream, moonPhases, moonrise, origin, seasons, retrograde, poleStarScene, cultures, starlight, skylight, telescope, comets, aurora, satellites, tides, starDrift, ladder, parallax, lightTime, life, hunt, fallIn, ripples, sling, voyager, sizes, localGroup, collision, expansion,
  chicxulub, asteroids, iceAges, coldSnap, solarStorms, stardust, madeOf, radio,
];
