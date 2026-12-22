import { grandTour, milkyWayBand, neighbourhood, visibleStars } from './galaxy';
import { nightSky, perseids, seasonsSky, skyExoplanet, skyMars, skyPluto } from './sky';
import { lunarEclipse, moonFace, orbitalPlanes, solarEclipse, solarSystem } from './solar';
import type { SceneDef } from './types';

export const SCENES: readonly SceneDef[] = [
  solarSystem, orbitalPlanes, solarEclipse, lunarEclipse, moonFace, seasonsSky, nightSky, perseids,
  skyMars, skyPluto, skyExoplanet, visibleStars, neighbourhood, milkyWayBand, grandTour,
];
