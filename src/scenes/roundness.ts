import { escape, fastest, gravity, looks, lumps, radius, SPINNERS, squash, STUFF, tallest, WORLDS, type Stuff } from '../core/roundness';
import { kmToAu } from '../core/units';
import { scale, sub, type Vec3 } from '../core/vec';
import { isBodyId } from '../data/bodies';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

let view = 'grow';
let size = Math.log10(12);
let stuff: Stuff = STUFF.rock;
let world = WORLDS[0]!;
let ball = SPINNERS[0]!;
let day = Math.log10(24);
let turn = 0;
let running = true;
let last = 0;
let drawn = '';
const COLORS = { rock: '#a08c7a', ice: '#cdd9e2' };
const BALLS: Record<string, string> = { earth: '#5b8ecb', jupiter: '#d9b48a', saturn: '#e6cf98' };
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const km = () => 10 ** size;
const hours = () => 10 ** day;
const flat = () => squash(hours(), ball.density);
const length = (h: number) => (h < 10 ? `${Math.floor(h)} h ${Math.round((h % 1) * 60)} min` : `${h.toFixed(1)} hours`);
/** Half-lengths of the axes with the same amount of stuff as a ball of one unit: long, up, across. */
const axes = (): Vec3 => {
  if (view === 'spin') { const q = 1 - (flat() ?? squash(fastest(ball.density) * 1.001, ball.density)!), a = q ** (-1 / 3); return [a, a * q, a]; }
  if (view === 'real') { const r = radius(world) * 2; return [world.size[0] / r, world.size[2] / r, world.size[1] / r]; }
  return [1, 1, 1];
};
/** Shrinks a long world so that it stays on the screen. */
const fit = () => Math.min(1, 1.5 / Math.max(...axes()));
const lump = () => (view === 'spin' ? 0 : view === 'real' ? lumps(radius(world), STUFF[world.stuff]) * 0.6 : lumps(km(), stuff));
/** A round number of kilometres that makes a good ruler. */
function ruler(): { km: number; long: number } { const r = view === 'real' ? radius(world) : km(), p = 10 ** Math.floor(Math.log10(r)), k = [5, 2, 1].map((x) => x * p).find((x) => x <= r)!; return { km: k, long: (k / r) * (view === 'real' ? fit() : 1) }; }
function jump(r: number, d: number): string {
  const e = escape(r, d), h = 0.45 * (9.81 / gravity(r, d));
  return e < 3 ? 'You could jump clean off it, and never come down' : `A jump that lifts you 45 cm on Earth would take you ${h > 1000 ? `${n(h / 1000)} km` : `${n(h)} m`} up`;
}
function put(app: App): void {
  const e = app.engine, photo = view === 'real' && isBodyId(world.id) && world.id !== 'phobos';
  e.stage.balls = photo ? [{ id: world.id as 'earth', pos: [0, 0, 0], r: 1, spin: { pole: [0, 1, 0], prime: [Math.cos(turn), 0, -Math.sin(turn)] }, sun: [600, 450, 700] }] : [];
  e.rock.looks = photo ? [] : [{ axes: scale(axes(), fit()), lump: lump(), seed: view === 'real' ? WORLDS.indexOf(world) * 3.7 + 1.2 : 4.4, color: view === 'spin' ? BALLS[ball.id]! : COLORS[view === 'real' ? world.stuff : stuff.id], stripes: view === 'spin', turn }];
}
function chart(app: App): void {
  if (view !== 'grow' || app.engine.sideways) { app.chart(null); return; }
  app.chart({ title: 'How far from a ball', alt: `A curve that is high for small worlds and drops to nothing at about ${stuff.yields} km. Now ${km().toFixed(0)} km: ${looks(lump())}`, height: 135, lift: true, draw: (c) => drawRecord(c, {
    from: 0.7, to: 3.8, cursor: size, ticks: [1, 2, 3], tick: (t) => `${(10 ** t).toLocaleString('en-US')} km`, rows: [{ name: 'Lumpiness', color: '#f0c15a', value: (t) => lumps(10 ** t, stuff), say: (v) => looks(v), range: [0, 0.24] }] }) });
}

export const roundness: SceneDef = {
  id: 'round-worlds', q: null, title: 'Why are worlds round?', question: 'Why are planets round, and asteroids lumpy?',
  answer: [
    'Gravity pulls everything toward the middle. In a small rock it is far too weak to bend stone, so the rock keeps whatever shape it was knocked into. In a big world, the weight of a lump is more than the rock beneath can bear. It sinks, and what is left is a ball. A world in this state is in hydrostatic equilibrium.',
    'The change comes at about 300 km from middle to edge for rock, and 200 for ice, which gives way sooner. That is part of what makes a dwarf planet.',
    'It is also why Earth’s mountains stop at about 9 km. Much higher, and their own weight would push them down. On Mars, where things weigh less, there is one more than twice as high.',
    'No planet is a perfect ball, though. They spin, and that throws the middle outward. Saturn is a tenth wider than it is tall.',
  ],
  perView: true,
  setup(app) {
    size = Math.log10(12); stuff = STUFF.rock; world = WORLDS[0]!; ball = SPINNERS[0]!; day = Math.log10(24); turn = 0; running = true; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, limitMag: 5 });
    const L = app.engine.lines;
    L.set('rn-ruler', { space: 'world', color: '#f0c15a', width: 2.5, alpha: 1, pts: () => (view === 'spin' ? [] : [-1, 1].map((s) => onStage([0, -1.5, (s * ruler().long) / 2]))) });
    // The perfect ball of the same stuff, to compare.
    L.set('rn-ball', { space: 'world', color: '#8fc7ff', width: 1.4, alpha: 0.7, dashes: 50, pts: () => (view === 'spin' ? circle([0, 0, 0], [1, 0, 0], 1).map(onStage) : []) });
    L.set('rn-axis', { space: 'world', color: '#a39f97', width: 1.4, alpha: 0.8, pts: () => (view === 'spin' ? [[0, -1.35, 0] as Vec3, [0, 1.35, 0] as Vec3].map(onStage) : []) });
  },
  views: ([['grow', 'Pile up rock'], ['real', 'Real worlds'], ['spin', 'Spin it']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; turn = id === 'real' ? 1.2 : 0; // long side toward you
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'A world', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 1.8 }, dist: kmToAu(STAGE_KM) * 6.6 * (a.engine.width < a.engine.height ? 1.4 : 1), yaw: 0, pitch: id === 'spin' ? 0.04 : 0.12, fov: 45 }, i);
  } })),
  controls: () => {
    const run = { type: 'toggle' as const, id: 'run', label: 'Keep it turning', get: () => running, set: (v: boolean) => { running = v; } };
    if (view === 'grow') return [
      { type: 'slider', id: 'size', label: 'From middle to edge', min: 0.7, max: 3.8, step: 0.01, get: () => size, set: (v) => { size = v; }, format: (v) => `${n(10 ** v)} km` },
      { type: 'choice', id: 'stuff', label: 'Made of', options: Object.values(STUFF).map((s) => ({ value: s.id, label: s.name })), get: () => stuff.id, set: (v) => { stuff = STUFF[v as Stuff['id']]; } },
      { type: 'readout', id: 'shape', label: 'Its shape', value: () => ({ lumpy: 'Lumpy. The rock is stronger than the pull, so it keeps the shape it was knocked into', 'nearly round': 'Nearly round. The biggest lumps have sunk', round: 'Round. Any big lump sinks under its own weight' })[looks(lump())].replace('rock', stuff.id) },
      { type: 'readout', id: 'pull', label: 'Its pull', value: () => { const g = gravity(km(), stuff.density) / 9.81; return `${g < 0.1 ? `1/${n(1 / g)}` : g.toFixed(2)} of Earth’s. ${jump(km(), stuff.density)}`; } },
      { type: 'readout', id: 'high', label: 'Highest mountain it could hold', value: () => { const h = tallest(km(), stuff.density); return stuff.id === 'ice' ? 'Much lower than one of rock. Ice bends and creeps under its own weight' : h > km() ? 'As big as the world itself. That is why it can be any shape' : `About ${n(h)} km. Real ones are usually lower`; } },
      run,
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The pull and the jump are worked out for solid rock or ice. The shape is a sketch that follows real worlds: the change is gradual, and depends on how warm a world was, and what hit it. It is drawn the same width each time, so watch the ruler' },
    ];
    if (view === 'real') return [
      { type: 'choice', id: 'world', label: 'Which one', options: WORLDS.map((w) => ({ value: w.id, label: w.name })), get: () => world.id, set: (v) => { world = WORLDS.find((w) => w.id === v)!; turn = 1.2; } },
      { type: 'readout', id: 'about', label: 'About it', value: () => world.text },
      { type: 'readout', id: 'dims', label: 'Length, width and height', value: () => `${world.size.map((v) => (v > 1000 ? v.toLocaleString('en-US') : v.toFixed(0))).join(' × ')} km` },
      { type: 'readout', id: 'pull', label: 'Standing on it', value: () => jump(radius(world), world.density) },
      run,
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The three lengths are measured. For the Earth and the Moon you see a real map. The lumps and craters on the others are invented, in about the right amount' },
    ];
    return [
      { type: 'choice', id: 'ball', label: 'Start with', options: SPINNERS.map((s) => ({ value: s.id, label: s.name })), get: () => ball.id, set: (v) => { ball = SPINNERS.find((s) => s.id === v)!; day = Math.log10(ball.hours); } },
      { type: 'slider', id: 'day', label: 'Length of its day', min: Math.log10(1.9), max: Math.log10(24), step: 0.001, get: () => day, set: (v) => { day = v; }, format: (v) => length(10 ** v) },
      { type: 'readout', id: 'squash', label: 'Squashed by', value: () => { const q = flat(); return q === null ? `Too fast. It can’t hold together. The shortest day it could stand is ${length(fastest(ball.density))}` : q < 0.012 ? `1 part in ${n(1 / q)}. You would never notice` : `${(q * 100).toFixed(0)}% shorter from pole to pole than across the middle`; } },
      { type: 'readout', id: 'measured', label: 'The real one', value: () => `Day ${length(ball.hours)}, squashed by ${ball.real < 0.012 ? `1 part in ${n(1 / ball.real, 3)}` : `${(ball.real * 100).toFixed(0)}%`}. ${ball.text}` },
      { type: 'readout', id: 'haumea', label: 'Is anything this fast?', value: () => 'Haumea, a dwarf planet beyond Neptune, turns in under four hours. It has been pulled out into an egg, about twice as long as it is tall' },
      run,
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The squash is worked out for a ball of liquid with the same make-up all through. Real planets are heavier in the middle, so they bulge less. The dashed ring is a perfect ball with as much in it. An hour passes each second. Very fast ones would really go egg-shaped, like Haumea, before they broke' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running) turn += view === 'spin' ? (dt * 2 * Math.PI) / hours() : dt * 0.25;
    put(app);
    const key = `${view}/${size}/${stuff.id}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset: number): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return view === 'spin' ? [tag('rn-p', 'Spins about this line', [0, 1.35, 0], -24)] : [tag('rn-r', `${ruler().km.toLocaleString('en-US')} km`, [0, -1.5, 0], 6)];
  },
};
