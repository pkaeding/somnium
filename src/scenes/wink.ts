import { APART, BIG, DIM, dipHours, gap, LAP, light, magnitude, SHOWS, TILT } from '../core/wink';
import { raDecToWorld } from '../core/frames';
import { kelvinToRgb } from '../core/stars';
import { kmToAu } from '../core/units';
import { addScaled, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import type { Label } from '../render/labels';
import { STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const U = 0.105, SPLIT = DIM.weight / (BIG.weight + DIM.weight), way = raDecToWorld(47.0422, 40.9556);
let view = 'pair';
let tilt = TILT;
let phase = 0.8;
let running = true;
let last = 0;
let drawn = '';
const n = (v: number, k = 2) => Number(v.toPrecision(k)).toLocaleString('en-US');
/** Middle of each star on the stage, about their shared middle. */
function places(): { big: Vec3; dim: Vec3 } { const g = gap(phase, tilt); return { big: [-g[0] * SPLIT * U, -g[1] * SPLIT * U + 0.25, -g[2] * SPLIT * U], dim: [g[0] * (1 - SPLIT) * U, g[1] * (1 - SPLIT) * U + 0.25, g[2] * (1 - SPLIT) * U] }; }
const front = () => ((phase % 1) + 1.5) % 1 - 0.5;
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, X = (p: number) => 44 + ((p + 0.25) / 1.5) * (w - 54), Y = (p: number) => 8 + ((magnitude(p, tilt) - SHOWS) / 1.6) * (foot - 14);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('bright', 0, 10); g.fillText('faint', 0, foot - 6); g.textAlign = 'center'; for (const day of [0, 1, 2, 3]) g.fillText(day ? `${day} day${day > 1 ? 's' : ''}` : '0', X(day / LAP), h - 7);
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 500; i++) { const p = -0.25 + (1.5 * i) / 500; (i ? g.lineTo : g.moveTo).call(g, X(p), Y(p)); } g.stroke();
  const at = front() < -0.25 ? front() + 1 : front(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(at), Y(at), 4, 0, 7); g.fill();
}

export const wink: SceneDef = {
  id: 'the-star-that-winks', q: null, title: 'The star that winks', question: 'Why does one star go dim every three days?',
  answer: [
    'Because it is two stars, circling so close that to the eye they are one. Every 2 days, 20 hours and 49 minutes the dim one passes in front of the bright one and hides most of it. That is an eclipse, seen from 94 light-years away, and such a pair is an eclipsing binary.',
    'Its name is Algol, from the Arabic for “the ghoul’s head”. For ten hours it fades to a third of its light and comes back. You can watch it happen with your own eyes.',
    'Stars like this are how we weigh stars. The timing gives the weights, and the shape of the dip gives the sizes.',
  ],
  perView: true,
  setup(app) { view = 'pair'; tilt = TILT; phase = 0.8; running = true; drawn = ''; app.rate(0); },
  views: [
    { id: 'pair', label: 'Up close', go: (a: App, i: boolean) => { view = 'pair'; drawn = ''; a.engine.marks.marks = []; a.options({ orbits: false, only: [], ground: false, constellations: false, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The pair', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 24, yaw: -Math.PI / 2, pitch: 0, fov: 14 }, i); } },
    { id: 'sky', label: 'Find it in the sky', go: (a: App, i: boolean) => { view = 'sky'; a.chart(null); a.engine.stage.balls = []; a.options({ orbits: false, only: ['sun'], ground: false, atmosphere: false, constellations: true, constellationNames: true, bodyNames: false, starNames: true, deepSky: false, limitMag: 5.5 }); a.go(skyView(a.today, way, raDecToWorld(0, 90), 45), i); } },
  ],
  controls: () => (view === 'pair' ? [
    { type: 'readout', id: 'now', label: 'Now', value: () => { const p = front(), l = light(phase, tilt); return l > 0.9999 ? 'Both in full view, side by side' : Math.abs(p) < 0.25 ? `The dim one is in front. ${n(l * 100)}% of the light gets through` : `The bright one is in front. We lose only ${n((1 - l) * 100)}%`; } },
    { type: 'toggle', id: 'run', label: 'Let them circle', get: () => running, set: (v) => { running = v; } },
    { type: 'slider', id: 'phase', label: 'Or move them yourself', min: 0, max: 1, step: 0.002, get: () => ((phase % 1) + 1) % 1, set: (v) => { phase = v; running = false; }, format: (v) => `${(v * LAP * 24).toFixed(0)} hours` },
    { type: 'slider', id: 'tilt', label: 'Look at them from', min: 0, max: 35, step: 0.1, get: () => tilt, set: (v) => { tilt = v; }, format: (v) => (Math.abs(v - TILT) < 0.06 ? `${v}° above, as we do` : v === 0 ? 'Exactly edge-on' : `${v.toFixed(0)}° above`) },
    { type: 'readout', id: 'dip', label: 'The big dip lasts', value: () => { const h = dipHours(tilt); return h < 0.1 ? 'There is none. From up here neither hides the other, and nobody would know that this is a pair' : `${h.toFixed(0)} hours`; } },
    { type: 'readout', id: 'odd', label: 'The Algol puzzle', value: () => 'Heavy stars age faster. Yet the dim one is the older-looking, swollen star, and it is the lighter one. The answer: it used to be the heavier. As it swelled, its partner pulled off most of its gas' },
    { type: 'readout', id: 'planets', label: 'The same trick', value: () => 'A planet crossing its star makes a dip too, only a hundred times smaller or less. Most of the planets we know round other stars were found that way' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Sizes, gap and tilt are the measured ones, and the graph is worked out from them. The stars are ${APART.toFixed(0)} times the Sun’s radius apart. The dim one is really pulled into an egg shape, and there is a third star farther out, whose light is counted but not drawn` },
  ] : [
    { type: 'readout', id: 'where', label: 'Where to look', value: () => 'In Perseus, high on autumn and winter evenings in the north. Find the bright W of Cassiopeia, and look below it' },
    { type: 'readout', id: 'how', label: 'How to catch it', value: () => 'Look each clear night. Usually it is as bright as Almach, at the foot of Andromeda. On the night when it is plainly fainter, look again every hour. Astronomy magazines and websites list the times' },
    { type: 'readout', id: 'who', label: 'Who worked it out?', value: () => 'John Goodricke, a deaf English astronomer, still in his teens, timed it by eye in 1782 and 1783. He guessed that something dark was passing in front. It took a hundred years to prove him right' },
    { type: 'readout', id: 'old', label: 'An older record?', value: () => 'An Egyptian calendar of lucky and unlucky days, about 3,200 years old, may have Algol’s rhythm in it. Not everybody is convinced' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sky is the real one. Algol is shown at its usual brightness all the time' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'sky') { app.engine.marks.marks = app.engine.travelling ? [] : [{ pos: addScaled(f.eye, way, 10), color: '#f0c15a', px: 40, ring: true }]; return; }
    if (running && !app.engine.travelling) phase = (phase + dt / 9) % 1;
    const p = places(), spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 }, tone = (k: number, dim: number) => kelvinToRgb(k).map((c) => c * dim) as [number, number, number];
    app.engine.stage.balls = [{ id: 'sun', pos: p.big, r: BIG.r * U, spin, sun: [9, 9, 9], tint: tone(BIG.kelvin, 1) }, { id: 'sun', pos: p.dim, r: DIM.r * U, spin, sun: [9, 9, 9], tint: tone(DIM.kelvin, 0.5) }];
    const key = `${phase.toFixed(3)}/${tilt}`; if (key !== drawn) { drawn = key; app.chart({ title: 'How bright it looks', alt: 'A flat line with a deep dip every 2.9 days, and a very slight one half way between', height: 140, lift: true, draw: graph }); }
  },
  labels: (app): Label[] => (app.engine.travelling ? [] : view === 'sky' ? [{ key: 'wk-a', text: 'The winking star', dir: way, kind: 'place', priority: 90, offset: 26 }] : []),
};
