import { AGES, eraAt, heavens, LAP, OLDEST, turnSince } from '../core/dinosky';
import { dayThen, daysInYear, moonKm } from '../core/daylength';
import { galactocentricToWorld } from '../core/frames';
import { moonPhase } from '../core/motion';
import { bodyAltAz, firstTime } from '../core/search';
import { magFrom, starPos } from '../core/stars';
import { addScaled, norm, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { App } from '../ui/app';
import { CENTRE, gal } from './galaxy';
import type { SceneDef } from './types';

let view = 'night';
let ago = 150;
let running = false;
let last = 0;
let ms = 0;
let shown = '';
let made: { key: number; list: { dir: Vec3; mag: number; color: string }[] } = { key: -1, list: [] };
const TINT = ['#a9c4ff', '#cfdcff', '#ffffff', '#fff0d8', '#ffd2a0', '#ffb27a'];
/** Where the Sun was, on a circle about the middle of the galaxy. */
const was = (t: number): Vec3 => { const a = Math.PI + turnSince(t); return galactocentricToWorld([8.2 * Math.cos(a), 8.2 * Math.sin(a), 0.02]); };
const hours = (h: number) => `${Math.floor(h)} hours ${Math.round((h % 1) * 60)} minutes`;
const when = (v: number) => (v === 0 ? 'Today' : `${v} million years ago`);
/** The real stars, down to the same faintness. */
function tonight(app: App): typeof made.list {
  const c = app.engine.catalog, out: typeof made.list = [];
  for (let i = 0; i < c.count; i++) { const mag = magFrom(c, i, [0, 0, 0]); if (mag < 5.5) out.push({ dir: norm(starPos(c, i)), mag, color: TINT[Math.max(0, Math.min(TINT.length - 1, Math.floor((c.bv[i]! + 0.2) * 3.5)))]! }); }
  return out;
}
function dress(app: App): void {
  const night = view === 'night', e = eraAt(ago);
  app.options({ stars: !night, starNames: night && ago === 0, constellations: night && ago === 0 });
  app.engine.dinos.show = !night || ago === 0 ? 'none' : e.name.includes('Jurassic') || e.name.includes('Cretaceous') ? 'all' : 'trees';
  if (!night) app.engine.marks.marks = [];
  shown = '';
}
function look(app: App, instant: boolean): void {
  const { lat, lon } = app.location;
  // An evening with the young Moon up, and enough dusk left to see the animals by.
  ms = firstTime(app.today, 9e5, 40 * 864e5, (t) => { const s = bodyAltAz('earth', 'sun', lat, lon, t).alt; if (s > -10.5 || s < -13.5) return false; const m = bodyAltAz('earth', 'moon', lat, lon, t).alt, e = moonPhase(t).elongation; return m > 16 && m < 34 && e < 130; }) ?? app.today;
  app.time(ms); const m = bodyAltAz('earth', 'moon', lat, lon, ms), az = m.az - 6;
  app.engine.dinos.az = az; app.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat, lon }, az, alt: 17, fov: 52 }, instant);
}

export const dinoSky: SceneDef = {
  id: 'dinosaur-sky', q: null, title: 'The dinosaurs’ night sky', question: 'What did the night sky look like to the dinosaurs?',
  answer: [
    'You would have known the Moon, and maybe the planets. But not one constellation. Since the last big dinosaurs died, the Sun has gone more than a quarter of the way round the galaxy, and every star near us then has drifted off.',
    'Many of the stars we know best were not there at all. Rigel, Betelgeuse and Antares are younger than the great apes. When Tyrannosaurus looked up, they had not been born.',
    'The day was shorter by half an hour, so a year had about 372 days. The Moon was a tiny bit closer.',
  ],
  perView: true,
  setup(app) { view = 'night'; ago = 150; running = false; made.key = -1; app.rate(0); app.engine.lines.set('dn-way', { space: 'world', color: '#f0c15a', width: 2.4, alpha: 1, trail: true, pts: () => (view === 'galaxy' && ago > 0 ? Array.from({ length: 121 }, (_, i) => was((ago * (120 - i)) / 120)).reverse() : []) }); app.engine.lines.set('dn-round', { space: 'world', color: '#f0c15a', width: 1.2, alpha: 0.3, dashes: 90, pts: () => (view === 'galaxy' ? Array.from({ length: 181 }, (_, i) => was((LAP * i) / 180)) : []) }); },
  views: [
    { id: 'night', label: 'The night', go: (a, i) => { view = 'night'; running = false; a.options({ ground: true, atmosphere: true, orbits: false, bodyNames: false, constellationNames: false, limitMag: 5.6, deepSky: false, galaxy: true, only: ['moon'], enlarge: 1 }); dress(a); look(a, i); } },
    { id: 'galaxy', label: 'Our way round the galaxy', go: (a, i) => { view = 'galaxy'; running = false; a.options({ orbits: false, bodyNames: false, constellationNames: false, deepSky: false, galaxy: true, only: [], armNames: false }); dress(a); a.go(gal(CENTRE, 112000 * (a.engine.width < a.engine.height ? 1.3 : 1), 180, 62), i); } },
  ],
  controls: (app) => {
    const slide = { type: 'slider' as const, id: 'ago', label: 'When', min: 0, max: OLDEST, step: 1, get: () => ago, set: (v: number) => { ago = v; running = false; dress(app); }, format: when };
    const era = { type: 'readout' as const, id: 'era', label: 'On Earth', value: () => { const e = eraAt(ago); return `${e.name[0]!.toUpperCase()}${e.name.slice(1)}. ${e.who}`; } };
    const go = { type: 'buttons' as const, id: 'jump', label: 'Go to', actions: [['trex', 'Tyrannosaurus', 67], ['long', 'The long-necks', 150], ['first', 'The first dinosaurs', 230], ['now', 'Today', 0]].map(([id, label, v]) => ({ id: String(id), label: String(label), run: () => { ago = Number(v); running = false; dress(app); app.refresh(); } })) };
    if (view === 'night') return [
      slide, go, era,
      { type: 'readout', id: 'stars', label: 'The stars we know', value: () => { if (ago === 0) return 'All there, of course'; const yes = AGES.filter((s) => s.age > ago).map((s) => s.name), no = AGES.filter((s) => s.age <= ago).map((s) => s.name); return `${no.length ? `Not yet born: ${no.join(', ')}. ` : ''}Already shining, but somewhere else in the galaxy: ${yes.join(', ')}`; } },
      { type: 'readout', id: 'day', label: 'A day', value: () => { const h = dayThen(ago); return ago === 0 ? '24 hours, 365 to the year' : `About ${hours(h)}, and ${Math.round(daysInYear(h))} to the year`; } },
      { type: 'readout', id: 'moon', label: 'The Moon', value: () => { const gone = 384400 - moonKm(dayThen(ago)); return ago === 0 ? '384,400 km away, and leaving by 3.8 cm a year' : `About ${Number(gone.toPrecision(1)).toLocaleString('en-US')} km closer. It would look ${((gone / 384400) * 100).toFixed(1)}% wider, which nobody would notice. Its face was the same`; } },
      { type: 'readout', id: 'saturn', label: 'Saturn', value: () => 'It may have had no rings then. Some of the evidence says that they are less than 100 million years old, though that is still argued about' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Nobody can work out where the stars stood so long ago, so those are invented. Today’s are real. There are about as many as now, and a new set every few million years, because that is how long it takes for the whole sky to change. The Milky Way and the Moon are as they look today. The stars are brightened to show through the dusk. Ages of stars are good to a tenth or so at best' },
    ];
    return [
      slide, { type: 'toggle', id: 'run', label: 'Run time forward to today', get: () => running, set: (v) => { running = v; if (v && ago < 2) ago = OLDEST; } }, go, era,
      { type: 'readout', id: 'turn', label: 'Where we were', value: () => { const q = ago / LAP; return ago === 0 ? 'Here' : `${q > 0.98 && q < 1.02 ? 'Just about here, one lap ago' : `${Math.round(q * 100)}% of a lap back`}. One lap takes about ${LAP} million years`; } },
      { type: 'readout', id: 'laps', label: 'How old are we in laps?', value: () => 'The Sun has been round about 20 times. The dinosaurs, from first to last, had three quarters of one. People have had about a thousandth' },
      { type: 'readout', id: 'back', label: 'Do the same stars come back?', value: () => 'No. Each star goes round at its own speed, on its own path. After one lap the neighbours are all new' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The path is drawn as a plain circle. The real one goes in and out and bobs up and down. Estimates of one lap run from about 200 to 240 million years. The galaxy is drawn as it is now: its arms were elsewhere' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'galaxy') { if (running && !app.engine.travelling) { ago = Math.max(0, ago - dt * 25); if (ago === 0) running = false; } app.engine.marks.marks = [{ pos: was(ago), color: '#fff2c0', px: 34 }, ...(ago > 4 ? [{ pos: was(0), color: '#ffffff', px: 14, ring: true, alpha: 0.6 }] : [])]; return; }
    if (!f.site) { app.engine.marks.marks = []; return; }
    const glow: Mark = { pos: f.pos.get('moon')!, color: '#fff6e0', px: 46, alpha: 0.75 * f.arrival };
    const key = ago === 0 ? -2 : Math.floor(ago / 5); if (key !== made.key) made = { key, list: ago === 0 ? tonight(app) : heavens(ago).list.map((s) => ({ dir: s.dir, mag: s.mag, color: TINT[Math.floor(s.warm * TINT.length)]! })) };
    const same = `${key}/${f.arrival}/${f.eye.join()}`; if (same === shown && app.engine.marks.marks.length) return; shown = same;
    app.engine.marks.marks = [glow, ...made.list.map((s): Mark => ({ pos: addScaled(f.eye, s.dir, 10), color: s.color, px: 7 + 5 * Math.max(0, 3.5 - s.mag), alpha: f.arrival * Math.min(1, 0.6 * 10 ** (0.2 * (4 - s.mag))) }))];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    if (view === 'night') return [{ key: 'dn-m', text: 'The Moon', dir: sub(f.pos.get('moon')!, f.eye), kind: 'place', priority: 110, offset: 22 }];
    return [{ key: 'dn-s', text: ago < 1 ? 'The Sun, today' : `The Sun, ${Math.round(ago)} million years ago`, dir: sub(was(ago), f.eye), kind: 'place', priority: 110, offset: 18 }, ...(ago > 12 && Math.abs(ago - LAP) > 12 ? [{ key: 'dn-n', text: 'Today', dir: sub(was(0), f.eye), kind: 'place' as const, priority: 109, offset: -20 }] : [])];
  },
};
