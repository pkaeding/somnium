import { ANDROMEDA, beat, distance, fold, ragged, suns } from '../core/cepheid';
import { kelvinToRgb } from '../core/stars';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const RATE = 2;
let view = 'beat';
let days = 5.4;
let seen = 8;
let guess = 20;
let running = true;
let last = 0;
let day = 0;
let drawn = '';
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const far = (ly: number) => (ly >= 1e6 ? `${n(ly / 1e6)} million light-years` : `${n(ly)} light-years`);
const BEST = ragged(ANDROMEDA.days);
const neat = () => ragged(guess) < BEST * 1.35;
function plot(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, L = 48, X = (p: number) => L + p * (w - L - 10), Y = (v: number) => foot / 2 + v * (foot / 2 - 9);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('bright', 0, 10); g.fillText('faint', 0, foot - 8);
  if (view === 'beat') {
    g.textAlign = 'center'; for (const d of [0, 20, 40, 60]) g.fillText(d ? `${d} days` : '0', Math.min(w - 22, X(d / 60)), h - 7);
    g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 400; i++) (i ? g.lineTo : g.moveTo).call(g, X(i / 400), Y(0.85 * beat((60 * i) / 400 / days))); g.stroke(); return;
  }
  const pts = fold(guess); g.textAlign = 'center'; g.fillText('one beat', X(0.25), h - 7); g.fillText('the next', X(0.75), h - 7);
  g.strokeStyle = 'rgba(236,230,216,0.3)'; g.beginPath(); g.moveTo(X(0.5), 0); g.lineTo(X(0.5), foot); g.stroke();
  g.fillStyle = neat() ? '#8ff0b0' : '#ffffff'; for (const p of pts) for (const k of [0, 0.5]) { g.beginPath(); g.arc(X(k + p.phase / 2), Y((p.mag - ANDROMEDA.mag) / 0.75), 2.6, 0, 7); g.fill(); }
}
function chart(app: App): void {
  app.chart(view === 'beat' ? { title: 'Its light, day by day', alt: `A wave that climbs quickly and falls slowly, once every ${days.toFixed(1)} days`, height: 140, lift: true, draw: plot }
    : { title: 'Every night we looked, laid over one beat', alt: neat() ? 'The dots fall on one clean curve' : 'The dots are scattered. The beat is wrong', height: 240, lift: true, draw: plot });
}

export const cepheid: SceneDef = {
  id: 'stars-that-beat', q: null, title: 'Stars that beat time', question: 'How do we know how far away the galaxies are?',
  answer: [
    'Some big stars, the Cepheids, swell and shrink, brighten and fade, as regularly as a heartbeat. In 1908 Henrietta Swan Leavitt noticed something about them: the brighter the star truly is, the slower it beats.',
    'So time its beat, and you know how bright it really is. Then see how faint it looks, and you know how far away it must be. It is like judging the distance of a car at night from its headlights.',
    'Edwin Hubble found such a star in the Andromeda “cloud” in 1923. The sum put it far outside the Milky Way. It was not a cloud, but another galaxy. Do the sum yourself.',
  ],
  perView: true,
  setup(app) {
    view = 'beat'; days = 5.4; seen = 8; guess = 20; running = true; day = 0; drawn = '';
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
  },
  views: ([['beat', 'Watch one beat'], ['find', 'Measure Andromeda']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; a.engine.stage.balls = []; a.engine.marks.marks = [];
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The star', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: () => (view === 'beat' ? [
    { type: 'slider', id: 'days', label: 'It beats every', min: 3, max: 60, step: 0.1, get: () => days, set: (v) => { days = v; }, format: (v) => `${v.toFixed(1)} days` },
    { type: 'readout', id: 'true', label: 'So it truly shines like', value: () => `${n(suns(days))} Suns` },
    { type: 'slider', id: 'seen', label: 'In our sky it looks', min: 2, max: 26, step: 0.1, get: () => seen, set: (v) => { seen = v; }, format: (v) => (v < 6 ? 'Bright enough for the eye' : v < 10 ? 'Right for binoculars' : v < 15 ? 'Right for a garden telescope' : v < 22 ? 'Right for a big telescope' : 'Right for Hubble') },
    { type: 'readout', id: 'far', label: 'So it must be', value: () => `${far(distance(seen, days))} away` },
    { type: 'toggle', id: 'run', label: 'Let it beat', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'why', label: 'Why does it beat?', value: () => 'A layer inside the star traps heat when it is squeezed. The heat pushes the star outward, the layer thins and lets the heat go, and the star sinks back and squeezes it again' },
    { type: 'readout', id: 'see', label: 'See one yourself', value: () => 'Delta Cephei, in the far northern sky, beats every 5.4 days, and you can follow it by eye. It is about 890 light-years away. The Pole Star does it too, but only very slightly' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sums use a rule measured with the Hubble telescope, and leave out dust, which dims stars and makes them seem farther. The star swells twice as much here as a real one, and beats in seconds' },
  ] : [
    { type: 'slider', id: 'guess', label: 'Guess its beat', min: 10, max: 60, step: 0.1, get: () => guess, set: (v) => { guess = v; }, format: (v) => `${v.toFixed(1)} days` },
    { type: 'readout', id: 'fit', label: 'Do the dots line up?', value: () => { const k = ragged(guess) / BEST; return k < 1.35 ? 'Yes! One clean curve: up fast, down slowly' : k < 2.2 ? 'Nearly. Move it a little at a time' : 'No, they are all over the place'; } },
    { type: 'readout', id: 'far', label: 'Then Andromeda is', value: () => (neat() ? `${far(distance(ANDROMEDA.mag, guess))} away. The whole Milky Way is only about 100,000 across` : 'We can’t say until you find the beat') },
    { type: 'readout', id: 'hubble', label: 'What Hubble got', value: () => 'About 900,000 light-years: far too near, but far enough to settle it. Later Walter Baade found that there are two kinds of these stars, and Hubble had used the rule for the wrong one' },
    { type: 'readout', id: 'leavitt', label: 'Henrietta Leavitt', value: () => 'Leavitt was one of the women hired by Harvard to measure stars on glass plates, and listed 1,777 that change in the two Magellanic Clouds. All the stars in a cloud are about equally far away, so the ones that look brighter really are' },
    { type: 'readout', id: 'next', label: 'And farther still?', value: () => 'These stars work to some 100 million light-years. Beyond that we use exploding stars of a kind that all reach nearly the same brightness, and we learned how bright those are from galaxies that have both' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The dots are made up, but they keep the real star’s beat of 31.4 days and about its real brightness. Dust is left out, so the answer comes out a little too far: the best value is 2.5 million' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'beat') {
      if (running && !app.engine.travelling) day += (dt * RATE) / days;
      // Biggest a little after it is brightest; hottest when brightest.
      const b = -beat(day), k = 0.8 + 0.2 * b, [r, g, bl] = kelvinToRgb(5800 + 600 * b);
      app.engine.stage.balls = [{ id: 'sun', pos: [0, 0.2, 0], r: 0.75 * (days / 5.4) ** 0.16 * (1 - 0.1 * beat(day - 0.22)), spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9], tint: [r * k, g * k, bl * k] }];
    } else { if (!app.engine.travelling) day += dt / 4; app.engine.marks.marks = [{ pos: onStage([0, 0.3, 0]), color: '#fff2c0', px: 30 - 12 * beat(day) }]; }
    const key = `${view}/${days}/${guess}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => (app.engine.travelling || view === 'beat' ? [] : [{ key: 'cp-v', text: 'Hubble’s star in Andromeda', dir: sub(onStage([0, 0.3, 0] as Vec3), f.eye), kind: 'place', priority: 110, offset: 24 }]),
};
