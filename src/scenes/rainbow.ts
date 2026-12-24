import { bend, bow, crowd, out, path, ring, top, type Stuff } from '../core/rainbow';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'sky';
let sun = 18;
let stuff: Stuff = 'water';
let hit = 0.7;
let many = false;
const FAN = 26;
const RED = 650, BLUE = 430;
const line = (b: number, nm: number, k = 1): Vec3[] => path(b, bend(nm), k, 2.6).map(([x, y]) => onStage([x * 0.85 + 0.35, y * 0.85 + 0.35, 0]));
/** A point on the way out, inside the clear part of the page. */
const eye = (): Vec3 => { const p = path(many ? 0.86 : hit, bend(RED), 1, 2.6), a = p.at(-2)!, z = p.at(-1)!, k = 0.55; return [(a[0] + (z[0] - a[0]) * k) * 0.85 + 0.35, (a[1] + (z[1] - a[1]) * k) * 0.85 + 0.35, 0]; };
const aim = (app: App, instant: boolean): void => {
  const pitch = view === 'ice' ? -(sun + 2) * (Math.PI / 180) : -0.24;
  app.go({ mode: 'orbit', target: { kind: 'point', name: 'The sky', pos: STAGE_AT, min: 1e-6 }, dist: 0.001, yaw: -Math.PI / 2, pitch, fov: view === 'ice' ? 62 : 92 }, instant);
};

export const rainbow: SceneDef = {
  id: 'rainbow', q: null, title: 'What makes a rainbow?', question: 'What makes a rainbow?',
  answer: [
    'Sunlight going into raindrops, bouncing once off the back, and coming out again. The bending is called refraction. Each colour bends by a slightly different amount, so each comes out at its own angle.',
    'A rainbow is not a thing in a place. It is a set of directions: every drop that lies 42° from the point straight opposite the Sun sends you red light. So the bow moves when you move, and the person beside you sees another one, from other drops.',
    'That is also why you see one only when the Sun is behind you and low. With the Sun higher than 42°, the whole bow is below the ground.',
  ],
  perView: true,
  setup(app) {
    view = 'sky'; sun = 18; stuff = 'water'; hit = 0.7; many = false;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 3.5, deepSky: false, galaxy: false });
    const L = app.engine.lines, on = (f: () => Vec3[]) => () => (view === 'drop' ? f() : []);
    L.set('rb-drop', { space: 'world', color: '#bcd8ff', width: 2, alpha: 0.9, pts: on(() => circle([0.35, 0.35, 0], [0, 0, 1], 0.85).map(onStage)) });
    L.set('rb-red', { space: 'world', color: '#ff5a4a', width: 2.6, alpha: 1, pts: on(() => (many ? [] : line(hit, RED))) });
    L.set('rb-blue', { space: 'world', color: '#5a8cff', width: 2.6, alpha: 1, pts: on(() => (many ? [] : line(hit, BLUE))) });
    for (let i = 0; i < FAN; i++) L.set(`rb-f${i}`, { space: 'world', color: '#ff7a6a', width: 1.2, alpha: 0.75, pts: on(() => (many ? line((i + 0.5) / FAN, RED) : [])) });
  },
  views: ([['sky', 'After the rain'], ['drop', 'Inside a raindrop'], ['ice', 'A ring round the Sun']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; const r = a.engine.rainbow; r.mode = id === 'sky' ? 'rain' : id === 'ice' ? 'ice' : 'none'; if (id === 'ice') { sun = 24; r.stuff = 'water'; } else r.stuff = stuff; r.sun = sun; r.amount = 1;
    if (id === 'drop') a.go({ mode: 'orbit', target: { kind: 'point', name: 'A raindrop', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 7.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); else aim(a, i);
  } })),
  controls: (app) => (view === 'sky' ? [
    { type: 'slider', id: 'sun', label: 'How high the Sun is, behind you', min: 0, max: 60, step: 1, get: () => sun, set: (v) => { sun = v; app.engine.rainbow.sun = v; }, format: (v) => `${v}°` },
    { type: 'readout', id: 'height', label: 'Top of the bow', value: () => { const h = top(sun, stuff); return h > 0 ? `${h.toFixed(0)}° above the ground${sun < 2 ? '. At sunset it is a full half circle' : ''}` : 'Below the ground. No rainbow now: wait for the Sun to sink'; } },
    { type: 'choice', id: 'stuff', label: 'Raining', options: [{ value: 'water', label: 'Water, on Earth' }, { value: 'methane', label: 'Methane, on Titan' }], get: () => stuff, set: (v) => { stuff = v as Stuff; app.engine.rainbow.stuff = stuff; } },
    { type: 'readout', id: 'second', label: 'Look for the second bow', value: () => `Some light bounces twice. It makes a fainter bow about ${(bow(550, 2, stuff) - bow(550, 1, stuff)).toFixed(0)}° outside the first, with its colours the other way round. Between the two the sky is darker, because no drop there sends light your way` },
    { type: 'readout', id: 'centre', label: 'Where is the middle?', value: () => 'Always on the shadow of your own head. From an aeroplane you can sometimes see the whole circle' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The angles are worked out from how liquids bend light. The rain and hills are painted. ${stuff === 'methane' ? 'Titan has methane rain, but its thick haze hides the Sun, so nobody could see a bow there with their eyes. In infrared light it might show' : 'The bows are shown at their best: most are fainter'}` },
  ] : view === 'drop' ? [
    { type: 'slider', id: 'hit', label: 'Where the light goes in', min: 0, max: 0.99, step: 0.01, get: () => hit, set: (v) => { hit = v; many = false; }, format: (v) => (v < 0.05 ? 'The middle' : v > 0.95 ? 'The edge' : `${Math.round(v * 100)}% of the way to the edge`) },
    { type: 'readout', id: 'angle', label: 'It comes back at', value: () => `${out(hit, bend(RED)).toFixed(1)}° for red, ${out(hit, bend(BLUE)).toFixed(1)}° for blue` },
    { type: 'toggle', id: 'many', label: 'Light all over the drop', get: () => many, set: (v) => { many = v; } },
    { type: 'readout', id: 'why', label: 'Why 42°?', value: () => `Slide from the middle to the edge. The angle grows, stops at ${bow(RED).toFixed(1)}° when you are ${Math.round(crowd(bend(RED)) * 100)}% of the way out, and shrinks again. So a lot of light piles up at that one angle, and none goes beyond it. Turn on all the light to see the crowd` },
    { type: 'readout', id: 'who', label: 'Who worked it out', value: () => 'René Descartes traced ray after ray by hand and published it in 1637. Isaac Newton then explained the colours' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The paths follow the real law of bending. At each bounce some light also leaks out, which is not drawn. Real drops are round when small, and big ones are flattened a little by the air' },
  ] : [
    { type: 'slider', id: 'sun', label: 'How high the Sun is', min: 5, max: 60, step: 1, get: () => sun, set: (v) => { sun = v; app.engine.rainbow.sun = v; aim(app, true); }, format: (v) => `${v}°` },
    { type: 'readout', id: 'ring', label: 'The ring', value: () => `${ring(RED).toFixed(0)}° from the Sun all round: about the width of your spread hand, thumb to little finger, at arm’s length` },
    { type: 'readout', id: 'why', label: 'What makes it', value: () => 'Tiny six-sided crystals of ice in thin high cloud. Light goes in one side and out the next side but one, bent by at least 22°. The inner edge is reddish, and the sky inside the ring is darker' },
    { type: 'readout', id: 'often', label: 'How often?', value: () => 'More often than rainbows, in many places. Most people never look up at the right time. The Moon can have one too. Hide the Sun behind your hand or a roof, and never look straight at it' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The angles and the order of the colours are worked out. The cloud and hills are painted, and the ring is as bright as in a good one' },
  ]),
  labels: (app, f): Label[] => {
    if (app.engine.travelling || view !== 'drop') return [];
    const tag = (key: string, text: string, at: Vec3, offset = 16): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    return [tag('rb-in', 'Sunlight', [-1.45, 0.35 + 0.85 * (many ? 0.98 : hit), 0], -16), tag('rb-out', 'To your eye', eye(), 14)];
  },
};
