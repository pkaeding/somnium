import { cast, CHAPTERS, chapterAt, HOLES, holesLeft, logAt, placeOf, SGR_A, shining, holeLog } from '../core/ending';
import { kmToAu } from '../core/units';
import { ENDING_AT, ENDING_KM } from '../render/ending';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

const N = CHAPTERS.length - 1;
let along = 0;
let playing = true;
let last = 0;
let drawn = -1;
let shine: number[] = [];
const WORDS: [number, string][] = [[12, 'trillion'], [9, 'billion'], [6, 'million']];
function years(log: number): string {
  if (log < 14.99) { const [p, w] = WORDS.find(([k]) => log >= k)!; return `${Number((10 ** (log - p)).toPrecision(log - p < 1 ? 1 : 2)).toLocaleString('en-US')} ${w} years`; }
  return `a 1 with ${Math.round(log)} zeros after it, in years`;
}
function chart(app: App): void {
  if (!shine.length) { const c = cast(1500), top = shining(c, 8); shine = Array.from({ length: 201 }, (_, i) => Math.min(1, shining(c, logAt(i / 200)) / top)); }
  const pct = (v: number) => (v <= 0 ? 'none' : v < 0.01 ? 'under 1%' : `${Math.round(v * 100)}%`);
  app.chart({ title: 'What is left', alt: 'Shining stars fall to nothing by a hundred trillion years. Black holes last until a 1 with a hundred zeros', height: 175, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: 1, cursor: along, ticks: [0, 6, 9].map((k) => k / N), tick: (t) => (t ? `${Math.round(logAt(t))} zeros` : 'soon'), rows: [
      { name: 'Stars still shining', color: '#f0c15a', value: (t) => shine[Math.round(t * 200)]!, say: pct, range: [0, 1] },
      { name: 'Black holes', color: '#a9a0f0', value: (t) => holesLeft(logAt(t)) / HOLES.length, say: pct, range: [0, 1] }] }) });
}

export const ending: SceneDef = {
  id: 'the-end', q: null, title: 'How it all ends', question: 'How will it all end?',
  answer: [
    'Most likely not with a bang. The lights go out one by one. Stars use up their fuel, the gas for new ones runs out, and after ten to a hundred trillion years the sky is dark.',
    'Then come the slow things. Dead stars cool. Galaxies come apart. In the end only black holes remain, and even they shrink away by Hawking radiation, until the last one is gone in about a googol years. A googol is a 1 with a hundred zeros. This slow ending is called the heat death of the universe.',
    'That number is hard to feel. If the whole age of starlight, first star to last, were squeezed into a single second, the last black holes would still be going for far longer than the universe has existed.',
    'So we live very near the beginning. The universe is 14 billion years old, and has trillions of years of starlight ahead of it.',
    'It could go differently. Nobody knows what dark energy is, or whether it will stay as it is. Some recent surveys hint that it may be changing. The first chapters are fairly safe. The later they are, the more they are a best guess.',
  ],
  setup(app) {
    along = 0; playing = true; drawn = -1;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], stars: false, galaxy: false, deepSky: false, constellations: false });
    app.engine.ending.visible = true;
  },
  views: ([['above', 'From above', 0.62, 2.9], ['edge', 'From the edge', 0.09, 1.7]] as const).map(([id, label, pitch, far]) => ({ id, label, go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'A galaxy', pos: ENDING_AT, min: kmToAu(ENDING_KM) * 0.1 }, dist: kmToAu(ENDING_KM) * far * (a.engine.width < a.engine.height ? 1.7 : 1), yaw: 0.6, pitch, fov: 45 }, i) })),
  controls: (app) => [
    { type: 'slider', id: 'along', label: 'From now', min: 0, max: 1, step: 0.002, get: () => along, set: (v) => { along = v; playing = false; }, format: (v) => (logAt(v) < 14.99 ? years(logAt(v)) : `${Math.round(logAt(v))} zeros`) },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'what', label: 'What is happening', value: () => { const c = chapterAt(along); return `${c.name}. ${c.text}`; } },
    { type: 'readout', id: 'when', label: 'How long from now', value: () => { const l = logAt(along), t = years(l); return `${t[0]!.toUpperCase()}${t.slice(1)}${l > 15 ? `. The universe’s age so far has only ten` : ''}`; } },
    { type: 'buttons', id: 'jump', label: 'Go to', actions: [
      { id: 'stars', label: 'The last stars', run: () => { along = placeOf(13.2); playing = false; app.refresh(); } },
      { id: 'ours', label: 'Our own black hole’s end', run: () => { along = placeOf(holeLog(SGR_A)); playing = false; app.refresh(); } },
    ] },
    { type: 'readout', id: 'scale', label: 'How the slider works', value: () => 'Each chapter gets the same room, though every one is far longer than all the chapters before it put together' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'A made-up galaxy, with stars that last as long as real ones of their size. The galaxy is shown keeping its shape, but ours will probably lose its arms when it meets a neighbour. Black holes are ringed so you can find them, and embers are drawn far brighter than they would be' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing) along = along >= 1 ? 0 : Math.min(1, along + dt / 50);
    app.engine.ending.log = logAt(along);
    const k = Math.round(along * 250);
    if (k !== drawn) { drawn = k; chart(app); }
  },
};
