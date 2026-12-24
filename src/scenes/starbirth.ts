import { cloud, stars, step, SUNS, type Cloud } from '../core/starbirth';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { DEEP, deepTarget } from '../data/deepsky';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { gal } from './galaxy';
import type { SceneDef } from './types';

const SIZE = 1.75, COUNT = { low: 500, medium: 700, high: 900 } as const;
/** Millions of years for one unit of the model's time. */
const AGE = 2;
let view = 'cloud';
let warm = 0.35;
let seed = 2;
let running = true;
let last = 0;
let c: Cloud = cloud(8, 1, 1);
let gas: Motes[] = [];
let found: number[] = [];
const begin = (app: App): void => { c = cloud(COUNT[app.engine.quality], seed, warm); found = []; running = true; gas = [{ at: new Float32Array(c.n * 3), color: '#c07a52', px: 95, alpha: 0.075 }, { at: new Float32Array(c.n * 3), color: '#ffd2a0', px: 6, alpha: 0.22 }]; if (view === 'cloud') app.engine.motes.sets = gas; lay(); };
function lay(): void { let k = 0; for (let i = 0; i < c.n; i++) if (c.alive[i] && !c.star[i]) { const p = [c.at[3 * i]! * SIZE, c.at[3 * i + 1]! * SIZE, c.at[3 * i + 2]! * SIZE]; gas[0]!.at.set(p, 3 * k); gas[1]!.at.set(p, 3 * k++); } for (const g of gas) g.count = k; }
const tint = (suns: number) => (suns > 12 ? '#a9c4ff' : suns > 5 ? '#dfe8ff' : suns > 2 ? '#fff0d0' : '#ffb27a');
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const END = 2.2;

export const starBirth: SceneDef = {
  id: 'how-stars-are-born', q: null, title: 'How stars are born', question: 'How is a star born?',
  answer: [
    'In the dark, and in the cold. Between the stars drift huge clouds of gas, called molecular clouds, only about ten degrees above the coldest anything can be. Now and then part of one becomes heavy enough to fall in on itself.',
    'As it falls it breaks into clumps, and each clump goes on shrinking. The middle gets squeezed, and hot. It is now a protostar. When it passes about ten million degrees, hydrogen starts to turn into helium. This is nuclear fusion, and a star is alight.',
    'So stars are born in crowds. Most drift apart later. The Sun must once have had thousands of sisters, and nobody knows where they are now.',
    'Whether a cloud falls in depends on a tug of war: its weight pulls inward, while heat and stirring push outward. Try both.',
  ],
  perView: true,
  setup(app) {
    view = 'cloud'; warm = 0.35; seed = 2; begin(app);
    app.rate(0);
  },
  views: [
    { id: 'cloud', label: 'A cloud falls in', go: (a, i) => { view = 'cloud'; a.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false }); a.engine.motes.sets = gas; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The cloud', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0.2, fov: 45 }, i); } },
    { id: 'eagle', label: 'A real one', go: (a, i) => { view = 'eagle'; a.engine.motes.sets = []; a.engine.marks.marks = []; a.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 5.5, deepSky: true, galaxy: true }); a.go(gal(deepTarget(DEEP('eagle')), 170, 200, 12), i); } },
  ],
  controls: (app) => (view === 'cloud' ? [
    { type: 'slider', id: 'warm', label: 'Heat and stirring', min: 0.1, max: 4, step: 0.05, get: () => warm, set: (v) => { warm = v; begin(app); }, format: (v) => (v < 0.7 ? 'Little: weight wins' : v < 1.5 ? 'About even' : 'A lot: it pushes back') },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'again', label: 'Another cloud', run: () => { seed++; begin(app); app.refresh(); } }, { id: 'end', label: 'Skip to the end', run: () => { while (c.t < END) step(c, 0.012); found = stars(c); lay(); app.refresh(); } }] },
    { type: 'toggle', id: 'run', label: 'Let it go on', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'time', label: 'So far', value: () => `${n(c.t * AGE)} million years. ${found.length === 0 ? (c.t < 0.7 ? 'No stars yet' : 'Still no stars') : `${found.length} star${found.length === 1 ? '' : 's'}`}` },
    { type: 'readout', id: 'stars', label: 'The stars', value: () => (found.length === 0 ? (warm > 1.5 && c.t > 1 ? 'The cloud is spreading out and will be gone. No stars this time' : 'Watch for the first bright knots') : `The heaviest has gathered ${n(found[0]!)} Suns, the lightest ${n(found.at(-1)!)}. ${Math.round((found.reduce((s, x) => s + x, 0) / SUNS) * 100)}% of the cloud has gone into stars`) },
    { type: 'readout', id: 'waste', label: 'Is it always so thorough?', value: () => 'No. Real clouds turn only a small part of their gas into stars. The first big stars are so hot and windy that they blow the rest away. That is left out here' },
    { type: 'readout', id: 'next', label: 'And then?', value: () => 'A young star the weight of the Sun is wrapped in falling gas for about half a million years. It then goes on shrinking for tens of millions more before it settles down. The disc left round it can turn into planets' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Every speck pulls on every other, and gas that meets loses speed. But it is a small model, with ${c.n} lumps of about half a Sun each, so it can’t make small stars. Real clouds make far more little stars than big ones` },
  ] : [
    { type: 'readout', id: 'what', label: 'The Eagle Nebula', value: () => 'A nursery thousands of light-years away, in the constellation Serpens. Hot young stars in the middle light up the gas that made them, and are eating it away' },
    { type: 'readout', id: 'pillars', label: 'The Pillars of Creation', value: () => 'Hubble’s famous picture of 1995 shows three fingers of cold gas inside this nebula. The longest is about 4 light-years. Webb looked again in 2022, and its infrared eyes showed newborn stars inside the dust' },
    { type: 'readout', id: 'near', label: 'Can I see one?', value: () => 'Yes. The nearest big nursery is the Orion Nebula. It is the fuzzy middle “star” of Orion’s sword, and easy to find with binoculars in the northern winter' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The nebula’s place, size and colours follow real ones. Its shape in depth is made up, and the pillars are too fine to show here' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.05, Math.max(0, f.t - last)); last = f.t; if (view !== 'cloud') return;
    if (running && !app.engine.travelling && c.t < END) { step(c, Math.min(0.012, dt * 0.16)); found = stars(c); lay(); }
    const m: Mark[] = []; for (let i = 0; i < c.n; i++) if (c.star[i] && c.alive[i]) { const s = c.weight[i]! * SUNS; m.push({ pos: onStage([c.at[3 * i]! * SIZE, c.at[3 * i + 1]! * SIZE, c.at[3 * i + 2]! * SIZE]), color: tint(s), px: 10 + 3.6 * Math.sqrt(s) }); } app.engine.marks.marks = m;
  },
  labels: (app, f): Label[] => {
    if (view !== 'cloud' || app.engine.travelling || !found.length) return [];
    let b = -1; for (let i = 0; i < c.n; i++) if (c.star[i] && c.alive[i] && (b < 0 || c.weight[i]! > c.weight[b]!)) b = i;
    const at: Vec3 = [c.at[3 * b]! * SIZE, c.at[3 * b + 1]! * SIZE, c.at[3 * b + 2]! * SIZE]; return [{ key: 'sb-b', text: `${n(c.weight[b]! * SUNS)} Suns`, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset: 24 }];
  },
};
