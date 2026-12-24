import { activityNeeded, auroraEdge, magneticLatitude, poleBearing, stormName } from '../core/aurora';
import { atLocalSolarHour, sunAltitude } from '../core/search';
import { kmToAu } from '../core/units';
import type { SurfaceView } from '../core/view';
import type { App } from '../ui/app';
import { home } from './sky';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const TROMSO = { name: 'Tromsø', lat: 69.65, lon: 18.96 };
let wanted = 1;

/** Late evening on the next date when it gets properly dark there. */
function darkEvening(app: App, p: { lat: number; lon: number }): number {
  for (let d = 0; d < 366; d++) {
    const t = atLocalSolarHour(app.today + d * DAY, p.lon, 22.5);
    if (sunAltitude('earth', p.lat, p.lon, t) < -13) return t;
  }
  return app.today;
}
const cityLine = (app: App): string => {
  const { name, lat, lon } = app.location;
  const m = magneticLatitude(lat, lon);
  const { overhead, low } = activityNeeded(m);
  const side = m < 0 ? 'southern' : 'northern';
  const facing = m < 0 ? 'south' : 'north';
  if (low > 9) return `${name} is too far from either magnetic pole. Only the rarest storms could bring them this far`;
  const show = low <= 0 ? 'The lights are in the sky on any clear, dark night' : `The ${side} lights show low in the ${facing} from about level ${Math.ceil(low)}`;
  return `${name}: ${show[0]!.toLowerCase()}${show.slice(1)}${overhead <= 0 ? ', often overhead' : overhead > 9 ? ', and never come overhead' : `, and come overhead at about level ${Math.ceil(overhead)}`}`;
};

export const aurora: SceneDef = {
  id: 'aurora', q: null, title: 'The northern lights', question: 'What are the northern lights?',
  answer: [
    'Air, glowing because it is being hit. The Sun blows a wind of charged particles, and Earth’s magnetic field catches some of their energy. It sends electrons racing down toward the poles, where they strike the thin air about 100 km up and higher.',
    'Each gas glows in its own colours. Oxygen gives the green, and a deep red much higher up. Nitrogen adds pink and violet along the lower edge on lively nights.',
    'The proper name is the aurora: borealis in the north, australis in the south. The lights form a ring round each magnetic pole, the auroral oval, all the time, both ends at once. Big outbursts on the Sun make the ring brighter and wider, and then people much farther from the poles can see it. Drag the slider to widen it.',
    'The ring’s place and the heights of the colours are real averages. The shapes of the curtains are made up. By eye the lights are paler than in photographs, because our colour vision is poor in the dark: tick the box to compare.',
  ],
  setup(app) {
    wanted = 1;
    const e = app.engine;
    e.aurora.visible = true;
    e.aurora.kp = wanted;
    e.aurora.eyes = false;
    app.options({ orbits: false, bodyNames: false });
  },
  views: [
    { id: 'under', label: 'Under the lights', go: (a, i) => {
      a.options({ constellations: false, only: null });
      a.time(darkEvening(a, TROMSO));
      a.rate(1);
      const v: SurfaceView = { mode: 'surface', site: { kind: 'body', body: 'earth', lat: TROMSO.lat, lon: TROMSO.lon }, az: 110, alt: 34, fov: 88 };
      a.go(v, i);
    } },
    { id: 'space', label: 'The ring from space', go: (a, i) => {
      a.options({ constellations: false, only: ['earth', 'sun'] });
      a.time(darkEvening(a, TROMSO));
      a.rate(120);
      a.go(orbitView('earth', kmToAu(21000), 172, 52, { lockSun: true }), i);
    } },
    { id: 'city', label: 'From your city', go: (a, i) => {
      a.options({ constellations: true, only: null });
      a.time(darkEvening(a, a.location));
      a.rate(1);
      a.go(home(a, poleBearing(a.location.lat, a.location.lon), 22, 80), i);
    } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'kp', label: 'Activity', min: 0, max: 9, step: 0.1, get: () => wanted, set: (v) => { wanted = v; }, format: (v) => `level ${v.toFixed(0)}, ${stormName(Math.round(v))}` },
    { type: 'toggle', id: 'eyes', label: 'As your eyes would see it', get: () => app.engine.aurora.eyes, set: (v) => { app.engine.aurora.eyes = v; } },
    { type: 'readout', id: 'ring', label: 'The ring reaches down to', value: () => `${auroraEdge(wanted).toFixed(0)}° magnetic latitude around midnight. Tromsø is at ${magneticLatitude(TROMSO.lat, TROMSO.lon).toFixed(0)}°, ${app.location.name} at ${Math.abs(magneticLatitude(app.location.lat, app.location.lon)).toFixed(0)}°` },
    { type: 'readout', id: 'near', label: 'Where you are', value: () => cityLine(app) },
  ],
  tick(app, f) {
    // Let the ring grow and shrink instead of jumping.
    const a = app.engine.aurora;
    a.kp += (wanted - a.kp) * (1 - Math.exp(-f.dt * 3));
    if (Math.abs(a.kp - wanted) < 0.01) a.kp = wanted;
  },
};
