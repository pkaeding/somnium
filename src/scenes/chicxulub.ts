import { ASTEROID, bombs, chill, CRATER_KM, fallout, heat, sayTime, secondsAt, shroud, SITE } from '../core/chicxulub';
import { atLocalSolarHour } from '../core/search';
import { kmToAu } from '../core/units';
import { addScaled, sub } from '../core/vec';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import { above, ground } from './earthview';
import type { SceneDef } from './types';

const JUNE = Date.UTC(2026, 5, 21);
let step = 0;
let running = true;
let city = '';

const show = (app: App): void => {
  const t = secondsAt(step), b = app.engine.oldEarth.blast;
  Object.assign(b, { on: t > 0, front: fallout(t), heat: heat(t), shroud: shroud(t), chill: chill(t), fire: t <= 0 ? 0 : Math.min(1, t / 3) * Math.exp(-t / 420) });
};
const then = (app: App, instant: boolean, radii: number, from: number): void => {
  const { lat, lon } = SITE.then;
  app.engine.oldEarth.era = 'dinosaurs';
  step = from;
  running = true;
  app.time(atLocalSolarHour(JUNE, lon, 10));
  app.rate(0);
  show(app);
  app.go(above(app.engine.clock.ms, lat - 8, lon + (radii < 3 ? 4 : 16), radii), instant);
};
const happening = (t: number): string =>
  t < 0 ? 'A rock wider than Mount Everest is tall crosses the air in a few seconds' :
  t < 600 ? 'It punches through the crust. The ground splashes like water, rebounds higher than the Himalayas, and falls back' :
  t < 3600 ? 'Huge waves leave the Gulf. Melted rock, thrown clear of the air, arcs round the planet' :
  t < 86400 ? 'Falling back, billions of tiny glass beads heat the sky. Forests burn, near the crater and perhaps far beyond' :
  t < 6.3e7 ? 'Dust, soot and sulphur hide the Sun. Plants stop growing, on land and in the sea, and the food chains above them collapse' :
  t < 3.2e8 ? 'Light returns, but the cold lingers' : 'The sky clears. Warm centuries follow, from the gases let out of the rock. Three in four species are gone';

export const chicxulub: SceneDef = {
  id: 'chicxulub', q: null, title: 'The day the dinosaurs died', question: 'What did the asteroid do to Earth?',
  answer: [
    'It ended a world in an afternoon. About 66 million years ago the Chicxulub asteroid, some 10 to 15 km wide, hit the shallow sea where Mexico’s Yucatán coast is now. It dug a crater about 180 km across in minutes.',
    'The blast alone did not kill the dinosaurs. The dark did. The rock there was rich in sulphur, and the haze that rose from it, with dust and soot, shut out the Sun round the whole planet. Computer models give almost two years too dark for plants to grow, and cooling of up to about 15 degrees.',
    'Birds are the dinosaurs that made it. With the big animals gone, small furry ones spread into the empty places. Without this rock, we would very likely not be here.',
    'The clue that gave it away is a thin layer of clay found all over the world, rich in iridium, a metal rare on Earth and common in asteroids. The crater itself lies buried under the coast, and was matched to it only in 1991. It is called Chicxulub, after the village near its middle.',
  ],
  setup(app) {
    app.options({ orbits: false, bodyNames: false, starNames: false, only: ['earth', 'sun'] });
    const L = app.engine.lines;
    L.set('way-in', { space: 'world', color: '#ffd9a0', width: 3, trail: true, pts: (f) => {
      const t = secondsAt(step);
      if (app.viewId === 'here' || t >= 0) return [];
      // Down at a steep angle out of the north-east.
      const g = ground(f, SITE.then.lat, SITE.then.lon), e = ground(f, SITE.then.lat + 5, SITE.then.lon + 5);
      const on = (km: number) => addScaled(addScaled(g.at, g.up, kmToAu(km * 0.82)), sub(e.at, g.at), (km * 0.57) / 760);
      return [on(-t * ASTEROID.speed + 260), on(-t * ASTEROID.speed)];
    } });
    const ring = (key: string, km: number, color: string) => L.set(key, { space: 'world', color, width: 2.5, pts: (f) => {
      if (app.viewId !== 'here') return [];
      const g = ground(f, app.location.lat, app.location.lon, 4);
      return circle(g.at, g.up, kmToAu(km / 2), { n: 96 });
    } });
    ring('crater', CRATER_KM, '#ff9a5a');
    ring('rock', ASTEROID.km, '#f0c15a');
  },
  views: [
    { id: 'strike', label: 'The strike', go: (a, i) => then(a, i, 1.75, 0) },
    { id: 'world', label: 'The whole world', go: (a, i) => then(a, i, 4.2, 0.1) },
    { id: 'here', label: 'The crater over your city', go: (a, i) => {
      running = false;
      city = a.location.name;
      a.engine.oldEarth.era = null;
      const { lat, lon } = a.location;
      a.time(atLocalSolarHour(lat < 0 ? Date.UTC(2026, 11, 21) : JUNE, lon, 11));
      a.rate(0);
      a.go(above(a.engine.clock.ms, lat, lon, 1.09), i);
    } },
  ],
  controls: (app) => {
    const here = () => app.viewId === 'here';
    return [
      { type: 'slider', id: 'step', label: 'Time', min: 0, max: 1, step: 0.002, get: () => step, set: (v) => { if (here()) app.showView('world'); running = false; step = v; show(app); }, format: (v) => sayTime(secondsAt(v)) },
      { type: 'buttons', id: 'run', label: 'Playback', actions: [
        { id: 'go', label: 'Play', run: () => { if (here()) app.showView('strike'); if (step >= 1) step = 0; running = true; } },
        { id: 'stop', label: 'Stop', run: () => { running = false; } },
      ] },
      { type: 'readout', id: 'stage', label: 'What is happening', value: () => (here() ? `Orange: the crater, ${CRATER_KM} km across. Yellow: the asteroid, to scale. Change the city below` : happening(secondsAt(step))) },
      { type: 'readout', id: 'light', label: 'Sunlight reaching the ground', value: () => (here() ? 'As today' : `${Math.max(1, Math.round((1 - shroud(secondsAt(step))) * 100))}%, very roughly`) },
      { type: 'readout', id: 'cold', label: 'World temperature', value: () => { const c = Math.round(chill(secondsAt(step))); return here() || c === 0 ? 'Not yet changed much' : `About ${-c} degrees colder`; } },
      { type: 'readout', id: 'power', label: 'Energy', value: () => `Several billion Hiroshima bombs at once (about ${Math.round(bombs() / 1e9)} billion, for a rock ${ASTEROID.km} km wide at ${ASTEROID.speed} km a second)` },
      { type: 'readout', id: 'again', label: 'Could it happen again?', value: () => 'Rocks this big come perhaps once in a hundred million years. Astronomers have found nearly all that come near us, and none is on its way for at least a century' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The land is today’s coastlines, moved back to where the plates were. The real shores differed, and shallow seas covered much of North America and Europe. The colours are made up, and the stages follow published estimates that still vary' },
    ];
  },
  labels: (app, f) => {
    if (app.engine.travelling) return [];
    if (app.viewId === 'here') { const g = ground(f, app.location.lat, app.location.lon); return [{ key: 'city', text: app.location.name, dir: sub(g.at, f.eye), kind: 'place', priority: 99, offset: 12 }]; }
    const spots: [string, number, number, string][] = [['site', SITE.then.lat, SITE.then.lon, 'Chicxulub'], ['na', 50, -62, 'North America'], ['sa', -12, -40, 'South America'], ['af', 5, 0, 'Africa'], ['in', -14, 65, 'India'], ['eu', 44, 15, 'Europe'], ['as', 50, 85, 'Asia'], ['au', -50, 135, 'Australia']];
    return spots.flatMap(([key, lat, lon, text]) => {
      const g = ground(f, lat, lon);
      return g.seen && (key === 'site' || app.viewId === 'world') ? [{ key: `old-${key}`, text, dir: sub(g.at, f.eye), kind: 'place' as const, priority: key === 'site' ? 99 : 80, offset: key === 'site' ? 12 : 0 }] : [];
    });
  },
  tick(app, f) {
    if (running && app.viewId !== 'here' && !app.engine.travelling && app.engine.settled) {
      step = Math.min(1, step + f.dt / 32);
      if (step >= 1) running = false;
    }
    show(app);
    // Follow a change of city.
    if (app.viewId === 'here' && city !== app.location.name) app.refreshView();
  },
};
