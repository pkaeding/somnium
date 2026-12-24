import { moonLook, moonriseNight, PUNCH_DEG, type MoonNight } from '../core/moonlook';
import { siteState, type SurfaceView } from '../core/view';
import { DEG } from '../core/units';
import { norm, sub } from '../core/vec';
import { CITIES, type Place } from '../data/places';
import { skyCircle } from '../render/lines';
import { HOUSE_M } from '../render/skyline';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const HOUR = 3600e3;
/** Metres of scene above and below the middle in the photograph, whatever the distance. */
const FRAME_M = 15;
const NEAR = 25;
const FAR = 1200;
let ring = true;
let away = FAR / 2;
let memo: { key: string; night: MoonNight; place: Place } | null = null;
function evening(app: App): { night: MoonNight; place: Place } {
  const here = app.location;
  const key = `${here.lat},${here.lon}`;
  if (memo?.key === key) return memo;
  let place = here;
  let night = moonriseNight(app.today, here.lat, here.lon);
  if (!night) {
    // Beside the poles the Moon takes days to rise, so there is no such evening.
    place = CITIES[0]!;
    night = moonriseNight(app.today, place.lat, place.lon)!;
    app.toast(`So near the pole, the full Moon does not rise at dusk. This is ${place.name} instead.`);
  }
  memo = { key, night, place };
  return memo;
}
const night = (app: App) => evening(app).night;
const look = (app: App, ms = app.engine.clock.ms) => { const { lat, lon } = evening(app).place; return moonLook(ms, lat, lon); };
const from = (app: App, az: number, alt: number, fov: number): SurfaceView => {
  const { lat, lon } = evening(app).place;
  return { mode: 'surface', site: { kind: 'body', body: 'earth', lat, lon }, az, alt, fov };
};
const photo = (app: App) => app.viewId === 'photo';
const lens = (m: number) => ({ fov: (2 * Math.atan(FRAME_M / m)) / DEG, alt: Math.atan(2.5 / m) / DEG + 0.05 });

function stand(app: App, ms: number, m: number): void {
  app.time(ms);
  const s = app.engine.skyline;
  s.az = look(app, photo(app) ? ms : night(app).rise).az;
  s.back = m - HOUSE_M;
}
const watch = (app: App, ms: number, instant: boolean) => {
  stand(app, ms, HOUSE_M);
  app.go({ ...from(app, look(app).az, look(app).alt, 30), track: 'moon' }, instant);
};

export const moonrise: SceneDef = {
  id: 'big-moon', q: null, title: 'The big rising Moon', question: 'Why does the Moon look so big when it rises?',
  answer: [
    'It isn’t bigger. It is a trick of the mind, called the Moon illusion. Measured, the rising Moon is the same size as the Moon overhead, or even very slightly smaller, because you are up to an Earth’s radius farther away from it.',
    'Test it outside: look through the hole of a hole punch, or a sheet of punched paper, held at arm’s length. The Moon fits inside at any hour. The ring here is that hole.',
    'Nobody has fully settled why we are fooled. Trees and houses are part of it, as is our sense that the sky near the horizon is farther away than the sky overhead. The orange colour is real: low down, moonlight crosses far more air, which scatters the blue away. The air also flattens the Moon a little at the very horizon, which is not drawn here.',
    'Those photographs of a gigantic Moon behind a house are honest too. The photographer stood far back and zoomed in. Distance shrinks the house but not the Moon.',
  ],
  setup(app) {
    ring = true;
    away = FAR / 2;
    const e = app.engine;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, only: ['moon', 'sun'] });
    e.skyline.visible = true;
    e.surface.hills = 0.08;
    e.lines.set('punch', { space: 'sky', color: '#6f9bff', alpha: 1, width: 2, pts: (f) => {
      if (!ring || photo(app) || !f.site) return [];
      return skyCircle(norm(sub(f.pos.get('moon')!, f.eye)), PUNCH_DEG / 2 + f.radPerPx / DEG, 64);
    } });
  },
  views: [
    { id: 'rise', label: 'Just risen', go: (a, i) => watch(a, night(a).rise, i) },
    { id: 'high', label: 'High up', go: (a, i) => watch(a, night(a).high, i) },
    { id: 'photo', label: 'The photographer’s trick', go: (a, i) => {
      stand(a, night(a).low, away);
      a.go(from(a, a.engine.skyline.az, lens(away).alt, lens(away).fov), i);
    } },
  ],
  controls: (app) => {
    const n = () => night(app);
    return [
      { type: 'slider', id: 'hours', label: 'Hours after moonrise', min: 0, max: 7, step: 0.02, get: () => (app.engine.clock.ms - n().rise) / HOUR,
        set: (v) => {
          if (photo(app)) app.showView('rise', true);
          app.time(n().rise + v * HOUR);
        }, format: (v) => Math.max(0, v).toFixed(1) },
      { type: 'slider', id: 'away', label: 'Step back, zooming in', min: Math.log10(NEAR), max: Math.log10(FAR), step: 0.005, get: () => Math.log10(away),
        set: (v) => {
          away = 10 ** v;
          if (!photo(app)) { app.showView('photo'); return; }
          app.engine.skyline.back = away - HOUSE_M;
          const view = app.engine.view;
          if (view.mode === 'surface') Object.assign(view, lens(away));
        }, format: () => `${away < 100 ? Math.round(away) : Math.round(away / 10) * 10} m away` },
      { type: 'readout', id: 'covers', label: 'At the house, the Moon spans', value: () => {
        const m = 2 * away * Math.tan((look(app).width * DEG) / 2);
        return photo(app) ? `${m.toFixed(1)} m${m < 1 ? '' : `, ${(m / 1.8).toFixed(1)} times the walker’s height`}` : 'choose “The photographer’s trick”';
      } },
      { type: 'readout', id: 'width', label: 'The Moon’s width in the sky', value: () => `${look(app).width.toFixed(3)}°` },
      { type: 'readout', id: 'versus', label: 'Compared with just risen', value: () => {
        const p = (look(app).width / look(app, n().rise).width - 1) * 100;
        return Math.abs(p) < 0.05 ? 'the same' : `${Math.abs(p).toFixed(1)}% ${p > 0 ? 'wider' : 'narrower'}`;
      } },
      { type: 'readout', id: 'far', label: 'Distance from you', value: () => `${(Math.round(look(app).km / 100) * 100).toLocaleString('en-US')} km` },
      { type: 'toggle', id: 'ring', label: 'Hole-punch ring', get: () => ring, set: (v) => { ring = v; } },
      { type: 'toggle', id: 'village', label: 'Houses and trees', get: () => app.engine.skyline.visible, set: (v) => { app.engine.skyline.visible = v; } },
    ];
  },
  labels: (app, f) => {
    if (!ring || photo(app) || !f.site) return [];
    const s = siteState(f.site.site, f.ms);
    return [{ key: 'punch', text: 'a hole-punch hole at arm’s length', dir: sub(f.pos.get('moon')!, s.eye), kind: 'place', priority: 99, offset: 14 }];
  },
};
