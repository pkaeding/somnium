import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { bare, layers, under, WORLDS, type Place } from '../core/warmth';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import { orbitView } from './solar';
import type { SceneDef } from './types';

let view = 'blanket';
let place: Place = 'venus';
let air = true;
let au: number = WORLDS.venus.au;
let drawn = '';
const RAYS = 12, SHELLS = 8;
const w = () => WORLDS[place];
const own = (p: Place) => layers(bare(WORLDS[p].au, WORLDS[p].back), WORLDS[p].real);
const blankets = () => (place === 'mercury' || !air ? 0 : Math.max(0, own(place)));
/** Sunlight alone, with the same share thrown back as now. */
const cold = () => bare(au, w().back);
const now = () => (place === 'mercury' ? bare(au, w().back) : under(cold(), blankets()));
const c0 = (t: number) => `${t < 0 ? 'minus ' : ''}${Math.abs(Math.round(t))} °C`;
const shells = () => (blankets() <= 0 ? 0 : Math.min(SHELLS, Math.max(1, Math.round(Math.log2(1 + blankets()) * 1.15))));
const ray = (i: number): Vec3[] => { const y = -0.9 + (1.8 * (i + 0.5)) / RAYS, x = -Math.sqrt(1 - y * y), bounced = i * 7 % RAYS < Math.round(w().back * RAYS); return bounced ? [[-2.4, y, 0], [x, y, 0], [x - 0.75, y + (y >= 0 ? 0.65 : -0.65), 0]] : [[-2.4, y, 0], [x, y, 0]]; };
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w: W, h } = got, row = h / 4, X = (t: number) => 62 + ((t + 100) / 600) * (W - 112);
  g.strokeStyle = 'rgba(236,230,216,0.3)'; g.beginPath(); g.moveTo(X(0), 0); g.lineTo(X(0), h); g.stroke();
  (Object.keys(WORLDS) as Place[]).forEach((p, i) => { const o = WORLDS[p], b = p === 'mercury' ? o.real : bare(o.au, o.back), y = i * row + row / 2; g.textAlign = 'left'; g.fillStyle = p === place ? '#ffffff' : '#b9b3a6'; g.fillText(o.name, 0, y + 4); g.fillStyle = '#f0815a'; g.fillRect(Math.min(X(b), X(o.real)), y - 4, Math.max(2, Math.abs(X(o.real) - X(b))), 8); g.fillStyle = '#8fd0ff'; g.fillRect(X(b) - 2, y - 7, 4, 14); g.fillStyle = '#ece6d8'; g.fillText(`${o.real}°`, X(Math.max(b, o.real)) + 6, y + 4); });
}
const chart = (app: App) => app.chart(view === 'blanket' ? { title: 'Without its air (blue mark), and real (end of red), °C', alt: (Object.values(WORLDS)).map((o) => `${o.name} ${o.real}`).join(', '), height: 112, lift: true, draw: graph } : null);

export const venusHeat: SceneDef = {
  id: 'why-venus-is-so-hot', q: null, title: 'Why Venus is so hot', question: 'Why is Venus hotter than Mercury?',
  answer: [
    'Mercury is closer to the Sun, but it has no blanket. Venus wears the thickest one of any rocky world: air 90 times as heavy as ours, nearly all of it carbon dioxide.',
    'Sunlight comes in as light. The ground warms, and tries to send the warmth back out as heat, which our eyes can’t see. Carbon dioxide lets light through but catches heat. So the heat has to work its way out slowly, and the ground gets hotter and hotter. This is the greenhouse effect.',
    'It is 464 °C down there, day and night, at the poles too. That would melt lead. Yet by its sunshine alone, with those bright clouds, Venus should be colder than the Earth.',
  ],
  perView: true,
  setup(app) {
    view = 'blanket'; place = 'venus'; air = true; au = WORLDS.venus.au; drawn = '';
    app.rate(0);
    const L = app.engine.lines, on = (f: () => Vec3[]) => () => (view === 'blanket' ? f().map(onStage) : []);
    for (let i = 0; i < RAYS; i++) L.set(`wm-r${i}`, { space: 'world', color: '#ffe08a', width: 1.5, alpha: 0.7, pts: on(() => ray(i)) });
    for (let i = 0; i < SHELLS; i++) L.set(`wm-s${i}`, { space: 'world', color: '#ff7a4a', width: 2.4, alpha: 0.75 - i * 0.05, pts: on(() => (i < shells() ? circle([0, 0, 0], [0, 0, 1], 1.09 + i * 0.075) : [])) });
  },
  views: [
    { id: 'blanket', label: 'Take off the blanket', go: (a, i) => { view = 'blanket'; drawn = ''; a.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The planet', pos: onStage([-0.2, 0, 0]), min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
    { id: 'real', label: 'Fly to Venus', go: (a, i) => { view = 'real'; drawn = ''; a.engine.stage.balls = []; a.options({ orbits: false, enlarge: 1, only: ['sun', 'venus', 'earth'], bodyNames: false, starNames: false, deepSky: false, limitMag: 5 }); a.go(orbitView('venus', kmToAu(24000), 40, 12), i); } },
  ],
  controls: () => (view === 'blanket' ? [
    { type: 'choice', id: 'place', label: 'Planet', options: (Object.keys(WORLDS) as Place[]).map((p) => ({ value: p, label: WORLDS[p].name })), get: () => place, set: (v) => { place = v as Place; au = w().au; air = true; } },
    { type: 'readout', id: 'temp', label: 'At the ground, on average', value: () => c0(now()) },
    { type: 'toggle', id: 'air', label: 'Let its air catch heat', get: () => air, set: (v) => { air = v; } },
    { type: 'slider', id: 'au', label: 'Move it to', min: 0.3, max: 2, step: 0.001, get: () => au, set: (v) => { au = v; }, format: (v) => `${v.toFixed(2)} times Earth’s distance` },
    { type: 'readout', id: 'gas', label: 'Its air', value: () => `${w().gas}.${w().air > 1 ? ` Pressing ${w().air} times as hard as ours: like being 900 metres under the sea` : ''}` },
    { type: 'readout', id: 'back', label: 'Sunlight thrown straight back', value: () => `${Math.round(w().back * 100)}%${place === 'venus' ? '. That is why it is so bright in our sky' : ''}` },
    { type: 'readout', id: 'us', label: 'And us?', value: () => 'We have a thin blanket, and need it. Without it the Earth would average about minus 18 °C, and the seas would freeze. By burning coal, oil and gas we are making it thicker' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The temperatures without air come from sunlight and distance alone. The blanket is a simple stack, set so that each planet comes out right where it is. It leaves out clouds that would change if you moved it. The number of red rings only hints at how thick it is' },
  ] : [
    { type: 'readout', id: 'see', label: 'What you see', value: () => 'Only the tops of the clouds. They are made of sulfuric acid and never open' },
    { type: 'readout', id: 'land', label: 'Has anything landed?', value: () => 'Yes, several Soviet craft, from 1970 on. They sent back pictures of flat brown rock. None lasted much more than two hours in that heat' },
    { type: 'readout', id: 'was', label: 'Was it always like this?', value: () => 'Perhaps not. Venus may once have had seas. If so, they boiled away, and the steam made it hotter still. Nobody is sure' },
    { type: 'readout', id: 'float', label: 'One pleasant place', value: () => 'About 50 km up, the warmth and the pressure are close to ours. Some people have dreamed of floating cities there' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Size, place and sunlight are real. To your eye the clouds would look almost blank' },
  ]),
  tick(app) {
    if (view === 'blanket') app.engine.stage.balls = [{ id: place, pos: [0, 0, 0], r: 1, spin: { pole: [0, 1, 0], prime: [0.6, 0, 0.8] }, sun: [-60, 0, 45], ambient: 0.08 }];
    const key = `${view}/${place}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (view !== 'blanket' || app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    return [tag('wm-t', c0(now()), [0, 0, 0], 0), tag('wm-l', 'Sunlight', [-1.75, 0, 0], 0), ...(shells() ? [tag('wm-h', 'Heat, caught', [0, -1.15 - shells() * 0.075, 0], 8)] : [])];
  },
};
