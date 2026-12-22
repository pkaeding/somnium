import { apophisAt, apophisPath, APOPHIS_CLOSEST, craterKm, foundShare, yearsBetween } from '../core/asteroids';
import { energyJ } from '../core/chicxulub';
import { kmToAu } from '../core/units';
import { add, len, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const GEO_KM = 42164;
/** Size of an imagined rock, metres, as a power of ten. */
let size = Math.log10(140);
let path: Vec3[] = [];

const metres = (): number => 10 ** size;
const round = (n: number, d = 2): string => Number(n.toPrecision(d)).toLocaleString('en-US');
const wide = (m: number): string => (m >= 1000 ? `${round(m / 1000)} km` : `${round(m)} metres`);
const span = (y: number): string => (y < 2 ? 'every year or so' : y >= 1e6 ? `every ${round(y / 1e6, 1)} million years or so` : `every ${round(y, 1)} years or so`);
const harm = (m: number): string =>
  m < 12 ? 'A bright fireball. It breaks up high in the air' :
  m < 35 ? 'Bursts in the air. The shock breaks windows across a city, as at Chelyabinsk in Russia in 2013' :
  m < 90 ? 'Can flatten a city. One of about this size knocked down 2,000 square km of Siberian forest in 1908' :
  m < 300 ? 'Wrecks a whole region, or raises great waves' :
  m < 900 ? 'Wrecks a large country' :
  m < 5000 ? 'Harm all over the world: dust dims the Sun and crops fail' : 'Another day like the dinosaurs’ last';
const bombs = (m: number): string => { const b = energyJ({ km: m / 1000, speed: 20, density: 3000 }) / 6.3e13; return b < 1 ? 'less than one Hiroshima bomb' : b >= 1e6 ? `${round(b / 1e6)} million Hiroshima bombs` : `${round(b)} Hiroshima bombs`; };
const rocks = (app: App) => app.engine.asteroids;

export const asteroids: SceneDef = {
  id: 'asteroids', q: null, group: 'Space and life on Earth', title: 'Asteroids near us', question: 'Could an asteroid hit us again?',
  answer: [
    'Yes, one day. But nothing big is known to be on its way. Every dot here is a real asteroid roughly a kilometre wide or more whose path comes near ours. Orange ones cross Earth’s distance from the Sun.',
    'Crossing is not hitting. Space is huge and Earth is tiny, and most of these paths pass above or below ours. The dots are drawn enormously too big, and the background stars are left out so that every dot is an asteroid.',
    'Nearly all the giants have been found, and none can hit in the next hundred years. The worry is the middling ones, big enough to wreck a city or a country. More than half of those over 140 metres are still unfound.',
    'We can do something about it, given warning. In 2022 NASA’s DART craft flew into a 160-metre asteroid moon on purpose, and shortened its orbit by 33 minutes.',
  ],
  setup(app) {
    size = Math.log10(140);
    path = [];
    rocks(app).load().then(() => { path = apophisPath(rocks(app).data!); }).catch((e: Error) => app.toast(e.message));
    const L = app.engine.lines;
    const pass = () => app.viewId === 'apophis';
    L.set('apophis', { space: 'world', color: '#ffd27a', width: 2, alpha: 0.7, pts: (f) => { const e = f.pos.get('earth')!; return pass() ? path.map((p) => add(e, scale(p, kmToAu(1)))) : []; } });
    L.set('tv', { space: 'world', color: '#e79be0', width: 1.5, alpha: 0.7, dashes: 60, pts: (f) => (pass() ? circle(f.pos.get('earth')!, f.spin.get('earth')!.pole, kmToAu(GEO_KM)) : []) });
  },
  views: [
    { id: 'swarm', label: 'The big ones', go: (a, i) => {
      rocks(a).show = 'swarm';
      a.options({ orbits: true, bodyNames: true, starNames: false, only: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter'], enlarge: 300, stars: false, galaxy: false, deepSky: false });
      a.time(a.today);
      a.rate((4 * DAY) / 1000);
      a.go(orbitView('sun', 6, 40, 42), i);
    } },
    { id: 'edge', label: 'From the side', go: (a, i) => {
      rocks(a).show = 'swarm';
      a.options({ orbits: true, bodyNames: true, starNames: false, only: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter'], enlarge: 300, stars: false, galaxy: false, deepSky: false });
      a.time(a.today);
      a.rate((4 * DAY) / 1000);
      a.go(orbitView('sun', 6, 40, 3), i);
    } },
    { id: 'apophis', label: 'A near miss in 2029', go: (a, i) => {
      rocks(a).show = 'apophis';
      a.options({ orbits: false, bodyNames: true, starNames: false, only: ['sun', 'earth', 'moon'], enlarge: 1, stars: true, galaxy: true, deepSky: true });
      a.time(APOPHIS_CLOSEST - 7 * HOUR);
      a.rate(1800);
      a.go(orbitView('earth', kmToAu(190000), 60, 38), i);
    } },
  ],
  controls: (app) => [
    { type: 'readout', id: 'count', label: 'On show', value: () => { const r = rocks(app); if (!r.count) return 'Loading…'; return app.viewId === 'apophis' ? 'Apophis, about 340 metres wide. Its passing speed is over 7 km a second' : `${r.count.toLocaleString('en-US')} asteroids. ${r.crossers.toLocaleString('en-US')} cross Earth’s distance`; } },
    { type: 'slider', id: 'hours', label: 'Apophis: hours from its closest', min: -40, max: 36, step: 0.25, get: () => Math.max(-40, Math.min(36, (app.engine.clock.ms - APOPHIS_CLOSEST) / HOUR)), set: (v) => { if (app.viewId !== 'apophis') app.showView('apophis'); app.time(APOPHIS_CLOSEST + v * HOUR); app.rate(0); }, format: (v) => (app.viewId !== 'apophis' ? 'April 2029' : Math.abs(v) < 0.13 ? 'closest' : `${Math.abs(v).toFixed(1)} ${v < 0 ? 'before' : 'after'}`) },
    { type: 'readout', id: 'gap', label: 'Its height above the ground', value: () => {
      const d = rocks(app).data;
      const p = d && app.viewId === 'apophis' ? apophisAt(d, app.engine.clock.ms) : null;
      if (!p) return 'At its closest, about 32,000 km: nearer than the ring of television satellites. It will miss, for certain';
      const km = len(p) - 6371;
      return `${round(km, 3)} km. ${km < GEO_KM - 6371 ? 'Nearer than the television satellites' : 'At its closest it dips nearer than the television satellites'}. On that night people in Europe, Africa and western Asia can see it without a telescope`;
    } },
    { type: 'slider', id: 'size', label: 'If one did hit: its size', min: 0.7, max: 4, step: 0.02, get: () => size, set: (v) => { size = v; }, format: (v) => wide(10 ** v) },
    { type: 'readout', id: 'harm', label: 'What it would do', value: () => { const c = craterKm(metres()); return `${harm(metres())}. ${c ? `Crater: about ${round(c)} km wide. ` : 'Usually no crater. '}Energy: ${bombs(metres())}`; } },
    { type: 'readout', id: 'often', label: 'How often, anywhere on Earth', value: () => `About ${span(yearsBetween(metres()))}. That is an average, not a timetable` },
    { type: 'readout', id: 'found', label: 'Found so far, that size and up', value: () => { const s = foundShare(metres()); return s > 0.93 ? 'Nearly all of them' : s < 0.02 ? 'Hardly any. They are too faint until they are close' : `Roughly ${Math.round(s * 20) * 5}%`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Orbits are from NASA’s JPL, seen as in 2026. The planets’ small tugs are left out, except for Apophis, whose path is JPL’s own. Damage and odds are round estimates that differ from study to study' },
  ],
  labels: (app, f) => {
    if (app.viewId !== 'apophis' || app.engine.travelling) return [];
    const p = rocks(app).apophis(f), s = f.spin.get('earth')!;
    const tv = add(f.pos.get('earth')!, scale(s.prime, kmToAu(GEO_KM)));
    return [...(p ? [{ key: 'apophis', text: 'Apophis', dir: sub(p, f.eye), kind: 'place' as const, priority: 99, offset: 8 }] : []), { key: 'tv', text: 'Television satellites', dir: sub(tv, f.eye), kind: 'line' as const, priority: 80 }];
  },
};
