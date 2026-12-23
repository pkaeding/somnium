import { apart, FAR, FROM, loop, miss, NEPTUNE, NINE, ODD, placeOf, SEEN, strays, TO, TRUE, URANUS } from '../core/hidden';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

let view = 'hunt';
let a = 36;
let at = 200;
let year = FROM;
let shown = false;
let running = true;
let last = 0;
let drawn = '';
let mine: number[] = [];
let now = { off: 0, weight: 0 };
const K = 1.85 / 40, FARK = 1 / 520;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const spot = (r: number, degrees: number): Vec3 => [r * K * Math.cos((degrees * Math.PI) / 180), 0, -r * K * Math.sin((degrees * Math.PI) / 180)];
const guessAt = (y: number) => at + (360 / a ** 1.5) * (y - 1846.73);
const work = () => { now = miss(a, at); mine = strays({ a, at, weight: Math.max(1e-9, now.weight) }); };
const NONE = Math.sqrt(SEEN.reduce((s, v) => s + v * v, 0) / SEEN.length);
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, top = Math.max(...SEEN.map(Math.abs)) * 1.25, X = (i: number) => 34 + (i / 65) * (w - 46), Y = (v: number) => foot / 2 - (Math.max(-top, Math.min(top, v)) / top) * (foot / 2 - 4);
  g.strokeStyle = 'rgba(236,230,216,0.25)'; g.beginPath(); g.moveTo(34, Y(0)); g.lineTo(w - 12, Y(0)); g.stroke();
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('ahead', 0, 8); g.fillText('behind', 0, foot - 6); g.textAlign = 'center'; for (const y of [1790, 1810, 1830, 1845]) g.fillText(String(y), X(y - FROM), h - 7);
  g.fillStyle = '#ffffff'; SEEN.forEach((v, i) => { if (i % 2) return; g.beginPath(); g.arc(X(i), Y(v), 2.2, 0, 7); g.fill(); });
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); mine.forEach((v, i) => (i ? g.lineTo : g.moveTo).call(g, X(i), Y(v))); g.stroke();
}
function chart(app: App): void { app.chart(view === 'hunt' ? { title: 'Uranus, ahead or behind: seen (white), yours (gold)', alt: `White dots: how far Uranus strayed, up to ${Math.max(...SEEN.map(Math.abs)).toFixed(0)} seconds of arc. Gold: what your planet would do. They differ by ${now.off.toFixed(1)}`, height: 135, lift: true, draw: graph } : null); }

export const hidden: SceneDef = {
  id: 'finding-a-hidden-planet', q: null, title: 'Finding a hidden planet', question: 'How do you find a planet nobody has seen?',
  answer: [
    'You watch the ones you can see. In the early 1800s Uranus would not keep to its path. Sometimes it ran a little ahead, sometimes behind. Perhaps something farther out was tugging at it.',
    'Two people sat down to work out where that something was, using only pen and paper: Urbain Le Verrier in France and John Couch Adams in England. Le Verrier sent his answer to the observatory in Berlin.',
    'Johann Galle and Heinrich d’Arrest looked that same night, 23 September 1846. Neptune was there, less than one degree from the place he had named.',
    'Now you try. Move your planet until the gold line runs through the white dots.',
  ],
  perView: true,
  setup(app) {
    view = 'hunt'; a = 36; at = 200; year = FROM; shown = false; running = true; drawn = ''; work();
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
    const L = app.engine.lines, hunt = (f: () => Vec3[]) => () => (view === 'hunt' ? f().map(onStage) : []);
    L.set('hd-u', { space: 'world', color: '#8fe0e8', width: 1.5, alpha: 0.7, pts: hunt(() => circle([0, 0, 0], [0, 1, 0], URANUS.a * K)) });
    L.set('hd-g', { space: 'world', color: '#f0c15a', width: 1.5, alpha: 0.7, dashes: 80, pts: hunt(() => circle([0, 0, 0], [0, 1, 0], a * K)) });
    L.set('hd-n', { space: 'world', color: '#6f8fff', width: 1.5, alpha: 0.8, pts: hunt(() => (shown ? circle([0, 0, 0], [0, 1, 0], NEPTUNE.a * K) : [])) });
    L.set('hd-tug', { space: 'world', color: '#f0c15a', width: 2.2, alpha: 0.9, pts: hunt(() => { const u = spot(URANUS.a, placeOf(URANUS, year)), g = spot(a, guessAt(year)), d = Math.hypot(g[0] - u[0], g[2] - u[2]), k = Math.min(0.9, 0.55 / d ** 2) / d; return [u, [u[0] + (g[0] - u[0]) * k, 0, u[2] + (g[2] - u[2]) * k]]; }) });
    FAR.forEach((o, i) => L.set(`hd-f${i}`, { space: 'world', color: ODD.includes(o.name) ? '#ff7a6b' : '#b9a7e8', width: 1.4, alpha: 0.75, pts: () => (view === 'nine' ? loop(o).map(([x, y]) => onStage([x * FARK, 0, -y * FARK])) : []) }));
    L.set('hd-nine', { space: 'world', color: '#f0c15a', width: 2.2, alpha: 0.95, dashes: 90, pts: () => (view === 'nine' ? loop(NINE).map(([x, y]) => onStage([x * FARK, 0, -y * FARK])) : []) });
    L.set('hd-nep', { space: 'world', color: '#6f8fff', width: 1.5, alpha: 1, pts: () => (view === 'nine' ? circle([0, 0, 0], [0, 1, 0], NEPTUNE.a * FARK).map(onStage) : []) });
  },
  views: ([['hunt', 'Hunt for Neptune'], ['nine', 'Is there another?']] as const).map(([id, label]) => ({ id, label, go: (p: App, i: boolean) => {
    view = id; drawn = ''; p.engine.stage.balls = []; p.engine.marks.marks = [];
    p.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: id === 'nine' ? onStage([-0.35, 0, 0.75]) : STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * (id === 'nine' ? 10 : 9), yaw: -Math.PI / 2, pitch: 1.2, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'hunt' ? [
    { type: 'slider', id: 'at', label: 'Your planet: which way, in 1846', min: 0, max: 359, step: 1, get: () => at, set: (v) => { at = v; work(); }, format: (v) => `${v}° round` },
    { type: 'slider', id: 'far', label: 'How far out', min: 25, max: 40, step: 0.5, get: () => a, set: (v) => { a = v; work(); }, format: (v) => `${v} times Earth’s distance` },
    { type: 'readout', id: 'fit', label: 'Does it explain Uranus?', value: () => `${now.weight <= 0 ? 'Not at all. It would tug the wrong way at the wrong times' : now.off < NONE * 0.12 ? 'Yes, almost perfectly' : now.off < NONE * 0.45 ? 'Partly. You are getting warm' : 'Hardly'}. ${now.weight > 0 ? `It would have to weigh ${n(now.weight * 332946)} Earths` : ''}` },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'look', label: 'Look through the telescope', run: () => { shown = true; app.refresh(); } }, { id: 'reset', label: 'Hide it again', run: () => { shown = false; app.refresh(); } }] },
    { type: 'readout', id: 'result', label: 'In the telescope', value: () => { if (!shown) return 'Point it when you are ready'; const d = apart(at, TRUE.at); return d < 1.5 ? 'There it is! As close as Le Verrier came' : d < 13 ? `Not in view, but only ${d.toFixed(0)}° away. Adams’s last answer was about 12° off` : `Nothing there. The real one is ${d.toFixed(0)}° away`; } },
    { type: 'toggle', id: 'run', label: 'Run the years from 1781', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'before', label: 'It had been seen before', value: () => 'Galileo drew it in his notes in the winter of 1612, near Jupiter, and took it for a star' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The white dots are not the old sightings. They are worked out from Neptune’s real weight and place, with both paths drawn as circles. A small error in distance hardly matters: Le Verrier had it well wrong and still found the planet' },
  ] : [
    { type: 'readout', id: 'why', label: 'What is odd', value: () => 'These are little icy worlds far beyond Neptune. Most of their long paths (purple) have their near ends on the same side of the Sun. Some astronomers think that a big planet is herding them' },
    { type: 'readout', id: 'nine', label: 'The suspect', value: () => `One study from 2025 says about ${NINE.weight} times as heavy as Earth, some ${NINE.a} times as far out, and taking nearly 5,000 years to go round. Earlier ones said heavier and farther. The gold line is one such path` },
    { type: 'readout', id: 'doubt', label: 'The doubts', value: () => 'We find such worlds only when they come close, and only where telescopes have looked. That alone could make a false pattern. And newly found ones (red) don’t fit' },
    { type: 'readout', id: 'when', label: 'How will we know?', value: () => 'By seeing it, or by looking everywhere and not seeing it. The new Vera Rubin telescope in Chile scans the whole southern sky every few nights, and should settle it' },
    { type: 'readout', id: 'fooled', label: 'It has gone wrong before', value: () => 'After Neptune, Le Verrier tried it again with Mercury, and named a planet inside its path: Vulcan. It was never found. Mercury strays because Newton’s law of gravity is not quite right, as Einstein showed' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sizes and directions of the 13 paths are measured ones, laid flat on one plane. In truth they are tilted, some a lot. Which way the gold path points is only a guess, opposite the crowd' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 };
    if (view === 'hunt') {
      if (running && !app.engine.travelling) { year += dt * 6; if (year > TO) year = FROM; }
      const m: Mark[] = [{ pos: onStage(spot(URANUS.a, placeOf(URANUS, year))), color: '#8fe0e8', px: 28 }, { pos: onStage(spot(a, guessAt(year))), color: '#f0c15a', px: 28 }];
      if (shown) m.push({ pos: onStage(spot(NEPTUNE.a, placeOf(NEPTUNE, year))), color: '#6f8fff', px: 34 }); app.engine.marks.marks = m;
      app.engine.stage.balls = [{ id: 'sun', pos: [0, 0, 0], r: 0.09, spin, sun: [9, 9, 9] }];
    } else app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#fff2c0', px: 26 }];
    const key = `${view}/${a}/${at}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'nine') { const far = loop(NINE, 4)[2]!; return [tag('hd-9', 'Planet Nine?', [far[0] * FARK, 0, -far[1] * FARK], -22), tag('hd-o', 'Neptune’s path', [0, 0, 0], 16)]; }
    return [tag('hd-lu', 'Uranus', spot(URANUS.a, placeOf(URANUS, year))), tag('hd-lg', 'Your planet', spot(a, guessAt(year)), -26), ...(shown ? [tag('hd-ln', 'Neptune', spot(NEPTUNE.a, placeOf(NEPTUNE, year)))] : []), tag('hd-y', String(Math.floor(year)), [0, 0, 0], 16)];
  },
};
