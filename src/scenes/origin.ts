import { moonLook, moonriseNight } from '../core/moonlook';
import { dayHours, MOON_FIRST_KM, MOON_NOW_KM, monthDays, timesWider } from '../core/origin';
import { DEG, kmToAu } from '../core/units';
import { addScaled, cross, norm, sub, type Vec3 } from '../core/vec';
import type { SurfaceView } from '../core/view';
import { CITIES } from '../data/places';
import type { Frame } from '../render/frame';
import type { ImpactColour } from '../render/impact';
import type { App } from '../ui/app';
import { skyCircle } from '../render/lines';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const R = kmToAu(6371);
let running = true;
let far = MOON_FIRST_KM;
/** A little to the right of the big Moon. */
const beside = (f: Frame): Vec3 => { const m = norm(sub(f.pos.get('moon')!, f.eye)); return norm(addScaled(m, norm(cross(m, f.site!.state.up)), Math.tan((0.26 * timesWider(far) + 4) * DEG))); };
const crash = (app: App) => app.engine.impact;
const num = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US');

const stage = (h: number): string =>
  h < 0.35 ? 'Theia, about as big as Mars, closes in' :
  h < 1 ? 'They hit at an angle, at over 9 km a second. Rock melts and boils' :
  h < 3.5 ? 'What is left of Theia swings out, and most of it falls back' :
  h < 9 ? 'Theia’s iron sinks into Earth. Rock is flung into orbit' : 'A disc of hot rock circles Earth, already clumping. The Moon will gather from it';

const collision = (app: App, instant: boolean, colour: ImpactColour): void => {
  const c = crash(app);
  Object.assign(c, { visible: true, colour, hour: 0 });
  running = true;
  app.rate(0);
  app.options({ orbits: false, bodyNames: false, starNames: false, only: [], moonScale: 1 });
  app.go(orbitView('earth', R * 13, 95, 48), instant);
};
const setFar = (app: App, km: number): void => { far = km; app.options({ moonScale: timesWider(km) }); };

export const origin: SceneDef = {
  id: 'moon-origin', q: null, title: 'How the Moon was made', question: 'Where did the Moon come from?',
  answer: [
    'Most likely, a crash. Some 4.5 billion years ago, soon after Earth formed, a world about the size of Mars ran into it. The wreckage flung into orbit gathered into the Moon. The lost world is called Theia, and the idea is the giant-impact hypothesis.',
    'The clues fit. The Moon has hardly any iron, as you would expect if it was made from outer layers after the iron had sunk. Its oldest rocks were once an ocean of melted rock. And Earth and Moon together have a lot of spin, which a glancing blow would give.',
    'One clue is awkward. Moon rock matches Earth rock almost exactly, yet in crashes like this one most of the disc comes from Theia. Perhaps Theia was made of the same stuff, or the crash was more violent and mixed the two. This is still argued over.',
    'The Moon first formed very close, and has been drifting away ever since as the tides hand it Earth’s spin. It still moves off by 3.8 cm a year, and our days are still getting longer.',
  ],
  setup(app) {
    far = MOON_FIRST_KM;
    app.engine.lines.set('now', { space: 'sky', color: '#f0c15a', alpha: 0.95, width: 2, pts: (f) => (app.viewId === 'sky' && f.site && timesWider(far) > 1.3 ? skyCircle(beside(f), 0.26, 48) : []) });
    crash(app).load().catch((e: Error) => app.toast(e.message));
  },
  views: [
    { id: 'crash', label: 'The crash', go: (a, i) => collision(a, i, 'heat') },
    { id: 'source', label: 'Who became the Moon', go: (a, i) => collision(a, i, 'source') },
    { id: 'sky', label: 'The young Moon in the sky', go: (a, i) => {
      running = false;
      crash(a).visible = false;
      let here = a.location;
      let night = moonriseNight(a.today, here.lat, here.lon);
      if (!night) { here = CITIES[0]!; night = moonriseNight(a.today, here.lat, here.lon)!; }
      a.time(night.rise + 2.5 * 3600e3);
      a.rate(0);
      a.options({ orbits: false, bodyNames: false, starNames: false, only: ['sun', 'moon'] });
      setFar(a, far);
      const m = moonLook(a.engine.clock.ms, here.lat, here.lon);
      a.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: here.lat, lon: here.lon }, az: m.az, alt: m.alt - 6, fov: 62 } satisfies SurfaceView, i);
    } },
  ],
  controls: (app) => {
    const c = crash(app);
    const sky = () => app.viewId === 'sky';
    return [
      { type: 'slider', id: 'hour', label: 'Hours into the crash', min: 0, max: 24, step: 0.05, get: () => c.hour, set: (v) => { if (sky()) app.showView('crash'); running = false; c.hour = v; }, format: (v) => v.toFixed(1) },
      { type: 'buttons', id: 'run', label: 'Playback', actions: [
        { id: 'go', label: 'Play', run: () => { if (sky()) app.showView('crash'); if (c.hour >= c.hours - 0.05) c.hour = 0; running = true; } },
        { id: 'stop', label: 'Stop', run: () => { running = false; } },
      ] },
      { type: 'readout', id: 'stage', label: 'What is happening', value: () => (sky() ? 'The Moon has gathered, and is slowly moving off' : stage(c.hour)) },
      { type: 'readout', id: 'colours', label: 'Colours', value: () => (sky() ? 'The small amber ring beside it is the size it looks today. The Moon wears its present face. The young one was hot, with none of these dark plains yet' : c.colour === 'heat' ? 'By heat: dark is solid rock, red to white is hotter and hotter' : 'Blue was Earth, amber was Theia. Darker shades are iron') },
      { type: 'slider', id: 'far', label: 'Distance to the Moon', min: MOON_FIRST_KM, max: MOON_NOW_KM, step: 100, get: () => far, set: (v) => { if (!sky()) { far = v; app.showView('sky'); } setFar(app, v); }, format: (v) => (v > MOON_NOW_KM - 200 ? 'as now' : `${num(v, 3)} km`) },
      { type: 'readout', id: 'then', label: 'With the Moon that far off', value: () => { const w = timesWider(far); return `${w > 1.05 ? `It looks ${num(w)} times as wide as now` : 'It looks as it does now'}. A day lasts ${dayHours(far).toFixed(0)} hours, and the Moon goes round in ${monthDays(far) < 1.5 ? `${(monthDays(far) * 24).toFixed(0)} hours` : `${monthDays(far).toFixed(0)} days`}`; } },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'A small physics simulation run for this page: gravity, pressure and heat for 14,000 lumps of rock and iron. Professional ones use up to a hundred million. The starting speed and angle are the usual best guess, not something we can check' },
    ];
  },
  labels: (app, f) => (app.viewId === 'sky' && f.site && timesWider(far) > 1.3 ? [{ key: 'now', text: 'Size today', dir: beside(f), kind: 'place', priority: 99, offset: 10 }] : []),
  tick(app, f) {
    const c = crash(app);
    if (!running || !c.run || !c.visible || app.engine.travelling) return;
    // Slower at first, while the most is happening.
    c.hour = Math.min(c.hours, c.hour + f.dt * (c.hour < 5 ? 0.22 : 0.7));
    if (c.hour >= c.hours) running = false;
  },
};
