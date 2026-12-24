import { FAR, images, ring } from '../core/lens';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'ring';
let weight = 12.1;
let off = 0;
let kind = 'galaxy';
let squash = false;
let last = 0;
let slide = true;
let swing = 0;
const suns = () => 10 ** weight, radius = () => ring(suns());
const EYE: Vec3 = [1.9, 0, 0], SRC: Vec3 = [-1.9, 0, 0], RAYS = 14;
const spread = () => 0.12 + 0.62 * ((radius() - ring(1e11)) / (ring(1e13) - ring(1e11)));
const point = (i: number): Vec3 => { const a = (2 * Math.PI * i) / RAYS, r = spread(); return [0, r * Math.cos(a), r * Math.sin(a)]; };
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const set = (app: App) => { const l = app.engine.lens; l.visible = view === 'ring'; l.radius = radius(); l.at = [off * 0.94, off * 0.34]; l.flat = squash ? 0.13 : 0; l.point = kind === 'quasar'; };
let memo = { key: '', count: 0 };
const count = () => { const key = `${weight}/${off}/${squash}`; if (memo.key !== key) memo = { key, count: images([off * 0.94, off * 0.34], radius(), squash ? 0.13 : 0).length }; return memo.count; };

export const lens: SceneDef = {
  id: 'light-bent-into-rings', q: null, title: 'Light bent into rings', question: 'Can gravity bend light?',
  answer: [
    'Yes. Weight bends space, and light follows the bend. A whole galaxy is heavy enough to act like a giant lens, a gravitational lens: we see things behind it stretched into arcs, doubled, or drawn out into a ring.',
    'If something far away is exactly behind the lens, light can come round every side equally. Then one small galaxy looks like a complete circle. It is called an Einstein ring.',
    'Slide the far galaxy out of line and watch the ring break into two pictures of the same thing.',
    'This is useful. The size of the ring tells us how heavy the lens is, dark matter included. And the lens makes things behind it brighter, so it works as a telescope the size of a galaxy.',
  ],
  perView: true,
  setup(app) {
    view = 'ring'; weight = 12.1; off = 0; kind = 'galaxy'; squash = false; slide = true; swing = 0;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4, deepSky: false, galaxy: false });
    const L = app.engine.lines, side = (f: () => Vec3[]) => () => (view === 'side' ? f().map(onStage) : []);
    for (let i = 0; i < RAYS; i++) {
      L.set(`ln-r${i}`, { space: 'world', color: '#8fc0ff', width: 1.8, alpha: 0.85, pts: side(() => [SRC, point(i), EYE]) });
      L.set(`ln-s${i}`, { space: 'world', color: '#f0c15a', width: 1.2, alpha: 0.5, dashes: 30, pts: side(() => { const p = point(i), k = (EYE[0] - SRC[0]) / EYE[0]; return [p, [EYE[0] - EYE[0] * k, p[1] * k, p[2] * k]]; }) });
    }
    L.set('ln-ring', { space: 'world', color: '#f0c15a', width: 2.4, alpha: 1, pts: side(() => circle(SRC, [1, 0, 0], spread() * ((EYE[0] - SRC[0]) / EYE[0]))) });
  },
  views: [
    { id: 'ring', label: 'What we see', go: (a, i) => { view = 'ring'; set(a); a.engine.marks.marks = []; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The lens', pos: STAGE_AT, min: 1e-6 }, dist: 0.001, yaw: -Math.PI / 2, pitch: 0, fov: 36 }, i); } },
    { id: 'side', label: 'Seen from the side', go: (a, i) => { view = 'side'; set(a); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The lens', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 9, yaw: -1.15, pitch: 0.28, fov: 45 }, i); } },
  ],
  controls: (app) => {
    const heavy = { type: 'slider' as const, id: 'weight', label: 'How heavy the lens is', min: 11, max: 13, step: 0.05, get: () => weight, set: (v: number) => { weight = v; set(app); }, format: () => `${n(suns() / 1e9)} billion Suns` };
    return view === 'ring' ? [
      { type: 'slider', id: 'off', label: 'Out of line by', min: 0, max: 4, step: 0.05, get: () => off, set: (v) => { off = v; slide = false; set(app); }, format: (v) => (v === 0 ? 'Nothing: exactly behind' : `${v.toFixed(2)} seconds of arc`) },
      heavy,
      { type: 'toggle', id: 'run', label: 'Slide it past by itself', get: () => slide, set: (v) => { slide = v; } },
      { type: 'readout', id: 'see', label: 'You see', value: () => (off < 0.03 && !squash ? `A ring, ${(2 * radius()).toFixed(1)} seconds of arc across. The Moon is ${n(1865 / (2 * radius()))} times as wide` : count() < 2 ? 'One picture, pushed a little outward' : `${count()} pictures of the same ${kind === 'galaxy' ? 'galaxy' : 'point of light'}`) },
      { type: 'choice', id: 'kind', label: 'What is behind', options: [{ value: 'galaxy', label: 'A blue spiral galaxy' }, { value: 'quasar', label: 'A quasar: a bright point' }], get: () => kind, set: (v) => { kind = v; set(app); } },
      { type: 'toggle', id: 'squash', label: 'A lens that is not quite round', get: () => squash, set: (v) => { squash = v; set(app); } },
      { type: 'readout', id: 'cross', label: 'Try this', value: () => 'Choose the quasar and the uneven lens, in line. You get four points: the Einstein Cross, a real thing found in 1985 in the constellation Pegasus. All four are one quasar, 8 billion light-years away' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The bending follows the real rule, for a lens that thins out as galaxies do. The galaxies are made up, and magnified about 9,000 times. Real rings are rarely so neat' },
    ] : [
      heavy,
      { type: 'readout', id: 'why', label: 'What happens', value: () => 'Light (blue) sets out in all directions. The part that would have missed us is bent inward by the lens, and reaches us from every side at once. We think it came straight (gold), so we see a ring' },
      { type: 'readout', id: 'sun', label: 'How was it first seen?', value: () => 'In the eclipse of 29 May 1919. Stars beside the hidden Sun seemed to have moved outward by up to 1.75 seconds of arc, about as Einstein had said. Overnight he was famous' },
      { type: 'readout', id: 'first', label: 'And the first lens?', value: () => 'In 1979: two quasars side by side turned out to be the same one, seen twice' },
      { type: 'readout', id: 'late', label: 'A star that exploded again', value: () => 'The ways round a lens differ in length. In 2014 Hubble saw one exploding star four times over. Astronomers worked out that light on a longer way was still coming, and in late 2015 it appeared, where and when they had said' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The shape is right but the angles are hugely stretched. If the lens were this far from you, the real ring would be thinner than a hair. The lens stands for one about ${n((FAR.lens * 3.26) / 1000)} billion light-years away` },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'side') { app.engine.marks.marks = [{ pos: onStage(SRC), color: '#7fb4ff', px: 44 }, { pos: onStage([0, 0, 0]), color: '#ffb866', px: 30 + 30 * spread() }, { pos: onStage(EYE), color: '#ffffff', px: 18, ring: true }]; return; }
    if (slide && !app.engine.travelling) { swing += dt; const s = Math.max(0, swing - 3) % 24; off = Math.round((s < 12 ? s / 12 : 2 - s / 12) * 3.4 * 100) / 100; }
    set(app);
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || view !== 'side') return [];
    const tag = (key: string, text: string, at: Vec3, offset = 24): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    return [tag('ln-a', 'Far galaxy', SRC), tag('ln-b', 'Heavy galaxy', [0, 0, 0]), tag('ln-c', 'You', EYE, 14), tag('ln-d', 'What you see', [SRC[0], spread() * 2, 0], -14)];
  },
};
