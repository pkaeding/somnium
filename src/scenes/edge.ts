import { above, air, circular, escape, horizon, lines as rule, nearestStop, STOPS, thrown, EARTH_KM, type Throw } from '../core/edge';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

let view = 'climb';
/** Height, as a stretched scale: km is this to the power of three. */
let up = 0;
let speed = 5;
let running = true;
let last = 0;
let drawn = '';
let clock = 0;
/** Height of the throw, km. High enough to see it clear of the ground. */
const START = 600;
const TOP = Math.cbrt(420);
const km = () => up ** 3;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const high = (v: number) => (v < 1 ? `${Math.round((v * 1000) / 10) * 10} m` : `${v < 20 ? v.toFixed(1) : v.toFixed(0)} km`);
const top = () => (view === 'low' ? 62 : 460);
/** A place some km up and some km along the ground, on the cut through the air. */
const spot = (h: number, along: number): Vec3 => { const a = along / EARTH_KM, r = 1 + h / EARTH_KM; return [Math.sin(a) * r, Math.cos(a) * r, 0]; };
let memo: { k: number; t: Throw } | null = null;
const shot = () => { if (memo?.k !== speed) memo = { k: speed, t: thrown(speed, START) }; return memo.t; };
const shown = () => STOPS.filter((s) => (view === 'low' ? s.km < 60 : s.km > 45 || s.km < 9));
function chart(app: App): void {
  if (view !== 'climb') { app.chart(null); return; }
  app.chart({ title: 'Air left, going up', alt: `Air pressure falls ten times for every sixteen kilometres or so. Now ${n(above(km()) * 100)} percent of that at the ground`, height: 125, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: 420, cursor: km(), ticks: [0, 100, 200, 300, 400], tick: (t) => `${t} km`, rows: [{ name: 'Pressure, in steps of ten', color: '#8fc7ff', value: (t) => Math.log10(above(t)), say: (v) => { const p = 10 ** v; return p > 0.001 ? `${n(p * 100)}%` : `1 / ${n(1 / p, 1)}`; }, range: [-11, 0] }] }) });
}

export const edge: SceneDef = {
  id: 'edge-of-space', q: null, title: 'Where space begins', question: 'Where does space begin?',
  answer: [
    'There is no edge. The air just gets thinner, about ten times thinner for every 16 km you climb at first, and there is still a trace of it at the Space Station.',
    'So people picked a line. Most use the Kármán line, at 100 km, and the United States uses 80. If you could drive straight up, you would be there in an hour.',
    'Climb and watch the sky. It goes from blue to deep violet to black while you are still well inside the air, and the horizon begins to bend.',
    'Getting up there is the easy part. To stay, you must also go sideways, at nearly 8 km a second. Try it in “Why it stays up”.',
  ],
  perView: true,
  setup(app) {
    up = 0; speed = 5; running = true; drawn = ''; clock = 0;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, limitMag: 5 });
    const L = app.engine.lines;
    for (const s of STOPS) L.set(`eg-${s.km}`, { space: 'world', color: s.km === 100 ? '#ff7a6b' : '#f0c15a', width: s.km === 100 ? 2.2 : 1.3, alpha: s.km === 100 ? 1 : 0.65, dashes: s.km === 100 ? undefined : 24, pts: () => {
      if ((view !== 'low' && view !== 'high') || !shown().includes(s)) return [];
      const w = top() * 0.33, [a, b] = s.km === 100 ? [-3 * w, 3 * w] : s.side < 0 ? [-w, -w * 0.06] : [w * 0.06, w]; return Array.from({ length: 25 }, (_, i) => onStage(spot(s.km, a + ((b - a) * i) / 24)));
    } });
    L.set('eg-path', { space: 'world', color: '#f0c15a', width: 2.4, alpha: 1, pts: () => (view === 'throw' ? shot().path.slice(0, Math.max(2, Math.ceil(clock * shot().path.length))).map(([x, y]) => onStage([x, y, 0])) : []) });
    L.set('eg-rest', { space: 'world', color: '#f0c15a', width: 1.2, alpha: 0.35, pts: () => (view === 'throw' ? shot().path.map(([x, y]) => onStage([x, y, 0])) : []) });
  },
  views: ([['climb', 'Climb'], ['low', 'The lowest 60 km'], ['high', 'Up to the Space Station'], ['throw', 'Why it stays up']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; clock = 0; running = true; const tall = a.engine.width < a.engine.height;
    a.engine.stage.balls = id === 'throw' ? [{ id: 'earth', pos: [0, 0, 0], r: 1, spin: { pole: [0, 0.92, 0.39], prime: [0, -0.39, 0.92] }, sun: [500, 500, 900], ambient: 0.12 }] : [];
    a.engine.airView.mode = id === 'climb' ? 'climb' : id === 'throw' ? 'none' : 'side'; a.engine.airView.top = top();
    if (id === 'climb') { up = Math.cbrt(0.3); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The sky', pos: STAGE_AT, min: 1e-6 }, dist: 0.001, yaw: -0.6, pitch: 0.06, fov: 62 }, i); return; }
    if (id === 'throw') { a.go({ mode: 'orbit', target: { kind: 'point', name: 'Earth', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 1.2 }, dist: kmToAu(STAGE_KM) * 6.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); return; }
    const mid = top() * 0.46;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The air', pos: onStage(spot(mid, 0)), min: kmToAu(20) }, dist: kmToAu(STAGE_KM) * ((top() * 1.55 * (tall ? 1.5 : 1)) / EARTH_KM), yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: () => {
    const run = { type: 'toggle' as const, id: 'run', label: view === 'climb' ? 'Keep climbing' : 'Keep it moving', get: () => running, set: (v: boolean) => { running = v; if (v && up >= TOP - 0.01) up = 0.3; } };
    if (view === 'climb') return [
      { type: 'slider', id: 'up', label: 'How high', min: 0, max: Number(TOP.toFixed(2)), step: 0.01, get: () => up, set: (v) => { up = v; running = false; }, format: (v) => high(v ** 3) },
      run,
      { type: 'readout', id: 'here', label: 'Here', value: () => nearestStop(km())?.text ?? (km() < 6 ? 'Ordinary air, and ordinary weather' : km() < 60 ? 'High up in the thin air. No plane or balloon stays here long' : 'Nothing stays here. It is too high for balloons and too low for satellites') },
      { type: 'readout', id: 'air', label: 'The air', value: () => { const a = above(km()); return `${a > 0.001 ? `${n(a * 100)}% of the air is still above you` : a > 1e-6 ? 'Next to nothing is left above you' : 'Fewer than one part in a million of the air is left above you'}. ${km() < 90 ? `It is about ${n(air(km()).kelvin - 273.15).replace('-', '−')} °C` : 'What there is is very hot, but too thin to warm you'}`; } },
      { type: 'readout', id: 'space', label: 'Is this space?', value: () => rule(km()) },
      { type: 'readout', id: 'see', label: 'The horizon', value: () => { const h = horizon(km()); return `${n(h.away)} km away${h.dip > 1 ? `, and ${h.dip.toFixed(0)}° below level` : ''}`; } },
      { type: 'readout', id: 'stars', label: 'Where are the stars?', value: () => 'Even in space, you can’t see them by day. The sunlit Earth is so bright that eyes and cameras can’t pick out faint points beside it' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The colours are worked out from how air scatters sunlight, with the height of the air to scale and the Sun halfway up the sky. The land and clouds are made up' },
    ];
    if (view === 'throw') return [
      { type: 'slider', id: 'speed', label: 'Throw it sideways at', min: 1, max: 12, step: 0.05, get: () => speed, set: (v) => { speed = v; clock = 0; }, format: (v) => `${v.toFixed(2)} km a second` },
      { type: 'readout', id: 'result', label: 'What happens', value: () => { const t = shot(); return t.ends === 'lands' ? `It comes down ${n(t.along)} km away, after ${n(t.minutes)} minutes` : t.ends === 'dips' ? `It nearly gets round, but dips to ${n(t.low)} km, where the air would slow it and bring it down` : t.ends === 'orbits' ? `It falls all the way round the Earth and never lands. A lap takes ${t.minutes < 120 ? `${t.minutes.toFixed(0)} minutes` : `${(t.minutes / 60).toFixed(1)} hours`}${t.high > START + 40 ? `, and it swings out to ${n(t.high)} km` : ''}` : 'Too fast to come back. It leaves the Earth for good'; } },
      { type: 'buttons', id: 'try', label: 'Try', actions: [{ id: 'bullet', label: 'Rifle bullet', run: () => { speed = 1; clock = 0; } }, { id: 'orbit', label: 'Just enough', run: () => { speed = Math.round(circular(START) * 100) / 100; clock = 0; } }, { id: 'away', label: 'Away for good', run: () => { speed = Math.ceil(escape(START) * 100) / 100; clock = 0; } }] },
      run,
      { type: 'readout', id: 'float', label: 'So why do astronauts float?', value: () => 'Not because gravity has gone. At the Space Station it is still about nine-tenths as strong as here. They float because they and the station are falling together, round and round' },
      { type: 'readout', id: 'newton', label: 'Whose idea was it?', value: () => 'Isaac Newton’s. He drew this picture in the 1680s, with a cannon on a very tall mountain, nearly 300 years before anyone could try it' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'It starts 600 km up, with no air in the way. The paths are worked out from the Earth’s pull, to scale, and its spin is left out. The time is speeded up' },
    ];
    return [
      { type: 'readout', id: 'look', label: 'Look how thin it is', value: () => (view === 'low' ? 'Every cloud, bird and mountain is in the bottom fifth of this picture. Three-quarters of the air is below 11 km' : 'All of the weather is the bright strip at the bottom. The Earth is 6,371 km from its middle to the ground, so on a classroom globe the air we breathe would be as thin as a coat of paint') },
      { type: 'readout', id: 'line', label: view === 'low' ? 'Why is the sky black up there?' : 'The red line', value: () => (view === 'low' ? 'The sky is only blue because there is air to scatter the light. By 25 km or so, there is too little left above you' : 'Space begins here, by the most common rule. Nothing changes when you cross it. Many experts now say that 80 km fits the facts better, since a satellite can dip that low and live') },
      ...shown().map((s) => ({ type: 'readout' as const, id: `s${Math.round(s.km)}`, label: `${s.name}${s.name.includes('km') ? '' : `, ${s.km} km`}`, value: () => s.text })),
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Heights and the bend of the ground are to scale. The blue shows how thick the air is, with the thin upper part made easier to see. The mountain is in the right proportion, and the northern lights are a sketch' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'climb') { up = Math.min(TOP, up + dt * 0.22); if (up >= TOP) running = false; }
      if (view === 'throw') clock = Math.min(1, clock + dt / 7);
    }
    app.engine.airView.km = km();
    const p = shot().path, at = p[Math.min(p.length - 1, Math.floor(clock * p.length))]!;
    app.engine.marks.marks = view === 'throw' ? [{ pos: onStage([at[0], at[1], 0]), color: '#ffffff', px: 16 }] : view === 'climb' ? [] : shown().map((s) => ({ pos: onStage(spot(s.km, s.side * top() * 0.02)), color: '#ffffff', px: 9 }));
    const key = `${view}/${up.toFixed(2)}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || (view !== 'low' && view !== 'high')) return [];
    return shown().map((s) => ({ key: `eg-${s.km}`, text: s.name, dir: sub(onStage(spot(s.km, s.side * top() * 0.175)), f.eye), kind: 'place', priority: s.km === 100 ? 120 : 100, offset: -20 }));
  },
};
