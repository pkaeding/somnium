import { activity, births, cycleAt, FIRST, inside, lap, LAST, spinRate, spots, wander } from '../core/suncycle';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT } from '../render/stage';
import { SUN_UNIT } from '../render/sunface';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

const DAY = 864e5;
const YEAR = 365.25 * DAY;
let view = 'face';
let when = 0;
let hot = false;
let running = true;
let deep = 0;
let walk = 0;
let last = 0;
let drawn = '';
let seen = { groups: 0, facing: 0 };
/** Where to put the Earth, for size. */
const HOME: Vec3 = [0, -1.1, 0.8];
const path = wander();
const year = (ms: number) => 1970 + ms / YEAR;
const date = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const state = (ms: number): string => {
  const c = cycleAt(ms), a = activity(ms), up = ms < c.peak;
  return a < 25 ? 'Quiet. Whole weeks may pass with no spots at all' : a > 0.8 * c.high ? 'Near its busiest' : up ? 'Getting busier' : 'Calming down';
};
function butterfly(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, from = Date.UTC(1996, 0, 1), to = LAST, foot = h - 18, X = (t: number) => 34 + ((t - from) / (to - from)) * (w - 44), Y = (lat: number) => foot / 2 - (lat / 45) * (foot / 2);
  g.fillStyle = 'rgba(240,193,90,0.55)';
  for (let d = Math.floor(from / DAY); d < to / DAY; d += 1) for (const s of births(d)) { const q = 0.6 + s.size * 0.5; g.fillRect(X(s.born * DAY), Y(s.lat), q, q); }
  g.strokeStyle = 'rgba(236,230,216,0.3)'; g.beginPath(); g.moveTo(34, Y(0)); g.lineTo(w - 10, Y(0)); g.stroke();
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('30° N', 0, Y(30)); g.fillText('0°', 0, Y(0)); g.fillText('30° S', 0, Y(-30));
  g.textAlign = 'center'; for (const y of [2000, 2010, 2020, 2030]) g.fillText(String(y), Math.min(w - 16, X(Date.UTC(y, 0, 1))), h - 7);
  if (when >= from) { g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(X(when), 0); g.lineTo(X(when), foot); g.stroke(); }
}
function chart(app: App): void {
  if (view === 'inside') { app.chart(null); return; }
  if (view === 'beat') { app.chart({ title: 'Where spots break out, year by year', alt: 'Dots make a row of butterfly shapes. Each cycle begins with spots far from the equator and ends with spots close to it', height: 150, lift: true, draw: butterfly }); return; }
  app.chart({ title: 'Sunspots since 1755', alt: `Twenty-five waves, about eleven years apart. Now ${activity(when).toFixed(0)}`, height: 125, lift: true, draw: (c) => drawRecord(c, {
    from: year(FIRST), to: year(LAST), cursor: year(when), ticks: [1800, 1850, 1900, 1950, 2000], tick: String, rows: [{ name: 'Sunspot number, smoothed', color: '#f0c15a', value: (y) => activity((y - 1970) * YEAR), say: (v) => v.toFixed(0), range: [0, 300] }] }) });
}
const set = (app: App, ms: number): void => { when = Math.max(FIRST, Math.min(LAST - DAY, ms)); app.time(when); };

export const sunNow: SceneDef = {
  id: 'sun-now', q: null, title: 'What is the Sun doing?', question: 'What is the Sun doing right now?',
  answer: [
    'Coming down from a peak. Every eleven years or so the Sun works itself up, then settles again. This is the solar cycle. It last peaked in October 2024, and should be quiet around 2030.',
    'You can tell by its spots. Each is a place where knotted magnetism pokes through and holds back the heat from below. A spot is over a thousand degrees cooler than the rest, so it looks dark, though alone in the night sky it would be blinding.',
    'Switch to ultraviolet and it turns inside out. The dark spots become the brightest places, under arches of gas at a million degrees.',
    'Never look at the Sun without proper eclipse glasses, and never through a telescope without a filter made for it.',
  ],
  perView: true,
  setup(app) {
    when = Math.min(app.today, LAST - DAY); hot = false; running = true; deep = 0; walk = 0; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, limitMag: 5 });
    const L = app.engine.lines, wall = (p: [number, number]): Vec3 => onStage([p[0], p[1], 0.004]);
    L.set('sn-walk', { space: 'world', color: '#1f4fd8', width: 2, alpha: 1, pts: () => (view === 'inside' ? path.slice(0, Math.max(2, Math.floor(walk * path.length))).map(wall) : []) });
    for (const [k, r] of [['a', 0.25], ['b', 0.71]] as const) L.set(`sn-${k}`, { space: 'world', color: '#2a1204', width: 1.6, alpha: 0.75, pts: () => (view === 'inside' ? [...circle([0, 0, 0.004], [0, 0, 1], r).filter((p) => p[0] >= 0).sort((p, q) => p[1] - q[1])].map(onStage) : []) });
    L.set('sn-deep', { space: 'world', color: '#8fc7ff', width: 2.4, alpha: 1, pts: () => (view === 'inside' ? circle([0.004, 0, 0], [1, 0, 0], Math.max(0.01, 1 - deep)).filter((p) => p[2] >= 0).sort((p, q) => p[1] - q[1]).map(onStage) : []) });
  },
  views: ([['face', 'Its face'], ['beat', 'The eleven-year beat'], ['inside', 'Inside']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; running = true; hot = false; walk = 0;
    set(a, id === 'beat' ? Date.UTC(2008, 11, 1) : a.today);
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: SUN_UNIT * 1.3 }, dist: SUN_UNIT * 5.6, yaw: id === 'inside' ? -Math.PI / 4 : 0, pitch: id === 'inside' ? 0.3 : 0, fov: 45 }, i);
  } })),
  controls: (app) => {
    const run = { type: 'toggle' as const, id: 'run', label: view === 'inside' ? 'Follow a bit of light' : 'Let time pass', get: () => running, set: (v: boolean) => { running = v; if (v && walk >= 1) walk = 0; } };
    if (view === 'inside') {
      const i = () => inside(1 - deep);
      return [
        { type: 'slider', id: 'deep', label: 'Go down', min: 0, max: 1, step: 0.01, get: () => deep, set: (v) => { deep = v; }, format: (v) => (v === 0 ? 'at the top' : v >= 0.99 ? 'to the middle' : `${Math.round(v * 100)}% of the way`) },
        { type: 'readout', id: 'heat', label: 'How hot', value: () => { const h = i().heat; return h < 0.05 ? 'About 5,500 °C, the part we see' : `${h < 10 ? h.toFixed(1) : h.toFixed(0)} million degrees`; } },
        { type: 'readout', id: 'dense', label: 'How thick', value: () => { const d = i().density; return d < 0.0012 ? 'Thinner than the air you breathe' : d < 1 ? `${Number(d.toPrecision(1))} times as dense as water` : `${Number(d.toPrecision(2))} times as dense as water${d > 11.3 ? ', and denser than lead. Yet it is a gas' : ''}`; } },
        { type: 'readout', id: 'zone', label: 'What goes on here', value: () => ({ core: 'The furnace. Hydrogen is pressed into helium, and four million tonnes of the Sun turn into light every second', glow: 'Light fights its way outward, bouncing from atom to atom. Nothing stirs', boil: 'The gas boils like thick soup. Hot blobs rise, cool at the top, and sink again. The magnetism that makes the spots is wound up here' })[i().zone] },
        run,
        { type: 'readout', id: 'light', label: 'The light’s journey', value: () => `${walk < 0.93 ? 'Bouncing about.' : 'Out, and away.'} It takes tens of thousands of years or more to get out, and then 8 minutes to reach you` },
        { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Heat and thickness follow the standard model of the Sun, checked by watching how the Sun rings like a bell. The layers are to scale. The colours are for telling them apart, the boiling is a sketch, and the light takes far more bounces than could be drawn' },
      ];
    }
    return [
      { type: 'slider', id: 'when', label: 'Date', min: 1755.2, max: 2030.9, step: 0.05, get: () => year(when), set: (v) => { running = false; set(app, (v - 1970) * YEAR); }, format: (v) => date((v - 1970) * YEAR) },
      { type: 'choice', id: 'light', label: 'See it in', options: [{ value: 'plain', label: 'Ordinary light' }, { value: 'hot', label: 'Extreme ultraviolet' }], get: () => (hot ? 'hot' : 'plain'), set: (v) => { hot = v === 'hot'; } },
      { type: 'readout', id: 'state', label: 'How busy', value: () => state(when) },
      { type: 'readout', id: 'number', label: 'Sunspot number', value: () => `${activity(when).toFixed(0)}, smoothed. ${seen.facing === 1 ? '1 group' : `${seen.facing || 'No'} groups`} facing us here. The number counts ten for each group and one for each spot` },
      run,
      { type: 'readout', id: 'spin', label: 'It turns unevenly', value: () => `Seen from Earth, the middle comes round in ${lap(0).toFixed(0)} days, and places near the poles in over ${Math.floor(lap(65))}. That winds up the magnetism, by ${((spinRate(0) - spinRate(60)) / 360 * 365.25).toFixed(0)} extra turns a year` },
      { type: 'buttons', id: 'jump', label: 'Go to', actions: [{ id: 'now', label: 'Now', run: () => set(app, app.today) }, { id: 'wild', label: '1958, the busiest', run: () => set(app, Date.UTC(1958, 2, 10)) }, { id: 'calm', label: '2008, dead calm', run: () => set(app, Date.UTC(2008, 11, 1)) }] },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The rise and fall is a smooth curve through the measured high and low of each cycle. The spots are invented, in the right number, sizes and places, so these are not today’s real ones${view === 'beat' ? '. The real chart has the same butterflies' : ''}. The dot in the ring is Earth to the same scale. After 2026 it is a forecast` },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'inside') { walk = Math.min(1, walk + dt / 26); if (walk >= 1) running = false; }
      else { set(app, when + dt * (view === 'beat' ? 45 : 1.3) * DAY); if (when >= LAST - 2 * DAY) running = false; }
    }
    const e = app.engine, s = spots(when); seen = s;
    Object.assign(e.sunFace, { visible: true, spots: view === 'inside' ? [] : s.list, hot: hot ? 1 : 0, cut: view === 'inside', busy: Math.min(1, activity(when) / 160), turn: (((when / DAY) * 13.2) % 360) * (Math.PI / 180) });
    e.marks.marks = view === 'inside' ? (walk < 1 ? [{ pos: onStage([...path[Math.min(path.length - 1, Math.floor(walk * path.length))]!, 0.006] as Vec3), color: '#ffffff', px: 18 }] : []) : [{ pos: onStage(HOME), color: '#6fb4ff', px: 18, ring: true, alpha: 0.8 }];
    e.stage.balls = view === 'inside' ? [] : [{ id: 'earth', pos: HOME, r: 1 / 109, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [500, 0, 0], ambient: 0.3 }];
    const key = `${view}/${(when / DAY / 20).toFixed(0)}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return view === 'inside' ? [tag('sn-core', 'Furnace', [0, 0.02, 0.1], 0), tag('sn-glow', 'Glowing', [0, 0.42, 0.28], 0), tag('sn-boil', 'Boiling', [0, -0.5, 0.66], 0)] : [tag('sn-earth', 'Earth, to scale', HOME, 12)];
  },
};
