import { shapeOfSpace } from './shape';
import { cosmicWeb } from './web';
import { feastScene } from './feast';
import { fringe } from './fringe';
import { kinds } from './kinds';
import { minutes } from './minutes';
import { recipe } from './recipe';
import { scales } from './scales';
import { marsSea } from './marssea';
import { bang } from './bang';
import { giants } from './giants';
import { magnet } from './magnet';
import { rain } from './rain';
import { guest } from './guest';
import { oneyear } from './oneyear';
import { sorted } from './sorted';
import { burning } from './burning';
import { deepfield } from './deepfield';
import { goldsmith } from './goldsmith';
import { heart } from './heart';
import { mercury } from './mercury';
import { meet } from './meet';
import { squeeze } from './squeeze';
import { planethood } from './planethood';
import { wink } from './wink';
import { arms } from './arms';
import { voyage } from './voyage';
import { tipped } from './tipped';
import { titan } from './titan';
import { rocket } from './rocket';
import { cepheid } from './cepheid';
import { jupiterStorms } from './jupiter';
import { ghosts } from './ghosts';
import { quasar } from './quasar';
import { wet } from './wet';
import { saturnRings } from './rings';
import { venusHeat } from './warmth';
import { calendar } from './calendar';
import { steer } from './steer';
import { floating } from './floating';
import { visitors } from './visitors';
import { starColours } from './glow';
import { lens } from './lens';
import { rainbow } from './rainbow';
import { lagrange } from './lagrange';
import { starBirth } from './starbirth';
import { hidden } from './hidden';
import { measureEarth } from './eratosthenes';
import { io } from './io';
import { moving } from './moving';
import { planetBirth } from './accrete';
import { weighing } from './weigh';
import { darkMatter } from './darkmatter';
import { twinkle } from './twinkle';
import { dinoSky } from './dinosky';
import { asteroids } from './asteroids';
import { solarStorms } from './storms';
import { birthday } from './birthday';
import { chicxulub } from './chicxulub';
import { coldSnap, iceAges } from './iceage';
import { comets } from './comets';
import { localGroup } from './localgroup';
import { skylight } from './skylight';
import { oldest } from './oldest';
import { origin } from './origin';
import { stardust } from './stardust';
import { madeOf } from './made';
import { collision } from './collision';
import { radio } from './radio';
import { cultures } from './cultures';
import { darkNight } from './darknight';
import { sailing } from './sailing';
import { ending } from './ending';
import { pulsars } from './pulsars';
import { grapefruit } from './grapefruit';
import { sundial } from './sundial';
import { oceans } from './oceans';
import { marsLife } from './marslife';
import { neighbours } from './drake';
import { apollo } from './apollo';
import { roundness } from './roundness';
import { sunNow } from './sunnow';
import { deflect } from './deflect';
import { galileo } from './galileo';
import { edge } from './edge';
import { earthscope } from './earthscope';
import { dayLength } from './daylength';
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
import { whatIf } from './whatif';
import type { SceneDef } from './types';

/** The list, section by section. "Next" follows the same order. */
export const SECTIONS: readonly { name: string; scenes: readonly SceneDef[] }[] = [
  { name: 'The solar system', scenes: [solarSystem, orbitalPlanes, sizes, grapefruit, retrograde, comets, planetBirth, planethood, tipped, meet, calendar, fringe] },
  { name: 'Other worlds', scenes: [mercury, saturnRings, jupiterStorms, venusHeat, wet, titan, oceans, io, roundness, marsSea, skyMars, skyPluto] },
  { name: 'Sun, Moon and Earth', scenes: [sunNow, solarEclipse, lunarEclipse, moonPhases, moonFace, moonrise, dream, origin, tides, dayLength, sundial, seasons] },
  { name: 'The night sky', scenes: [nightSky, birthday, seasonsSky, visibleStars, milkyWayBand, perseids, aurora, satellites, cultures, poleStarScene, twinkle, whatIf] },
  { name: 'Stars', scenes: [neighbourhood, starDrift, starColours, sorted, burning, starBirth, life, guest, wink, skyExoplanet, hunt, neighbours] },
  { name: 'Black holes and extremes', scenes: [giants, squeeze, fallIn, heart, pulsars, magnet, ripples, goldsmith, bang, rain, lens, quasar] },
  { name: 'Galaxies', scenes: [grandTour, deepfield, kinds, arms, darkMatter, localGroup, feastScene, collision] },
  { name: 'The whole universe', scenes: [scales, lightTime, expansion, darkNight, minutes, oldest, cosmicWeb, shapeOfSpace, recipe, oneyear, ending] },
  { name: 'How we know', scenes: [ladder, measureEarth, parallax, weighing, hidden, ghosts, cepheid, starlight, skylight, galileo, telescope, earthscope] },
  { name: 'Journeys', scenes: [moving, rocket, floating, steer, lagrange, edge, apollo, marsLife, sling, voyager, voyage, visitors] },
  { name: 'Space and life on Earth', scenes: [sailing, rainbow, dinoSky, chicxulub, asteroids, deflect, iceAges, coldSnap, solarStorms, stardust, madeOf, radio] },
];
export const SCENES: readonly SceneDef[] = SECTIONS.flatMap((s) => s.scenes);
