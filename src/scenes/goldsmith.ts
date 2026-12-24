import { between, cloud, CUBE, days, EARTH_TONNES, left, pitch, TONNES, WIDE } from '../core/goldsmith';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 5000, S = 2 / CUBE;
let view = 'crash';
let k = -1;
let running = true;
let last = 0;
let turn = 0;
let out = new Float32Array(0);
let shell = new Float32Array(0);
let heap = new Float32Array(0);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
/** Half the gap on screen. It shrinks less than the real one, as if we moved in; the stars grow to match, so the picture stays to scale. */
const half = () => Math.sqrt(between(left(k)) / 400);
const when = (): string => { if (k < 0) { const s = left(k); return s >= 1 ? `${Math.round(s)} seconds before` : 'less than a second before'; } const d = days(k); return d < 1e-4 ? 'the crash' : d < 1 / 24 ? `${Math.max(1, Math.round(d * 1440))} minutes after` : d < 2 ? `${Math.round(d * 24)} hours after` : `${Math.round(d)} days after`; };
/** Corners of a box standing on the ground, metres. */
const box = (w: number): Vec3[][] => { const c = (x: number, y: number, z: number): Vec3 => [(x - 0.5) * w * S, y * w * S - 1, (z - 0.5) * w * S]; return [[c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1), c(0, 1, 0)], [c(1, 0, 0), c(1, 1, 0)], [c(1, 0, 1), c(1, 1, 1)], [c(0, 0, 1), c(0, 1, 1)]]; };
const MAN_X = -1.28;

export const goldsmith: SceneDef = {
  id: 'where-gold-comes-from', q: null, title: 'Where gold comes from', question: 'Where does gold come from?',
  answer: [
    'From some of the most violent moments there are. The gold in a wedding ring was made before the Earth was, when dead stars crashed together or tore themselves open.',
    'In August 2017 we saw it happen. Two neutron stars, each heavier than the Sun and only as wide as a city, circled ever faster and ran together, 134 million light-years away. First the ripples in space arrived, then a flash.',
    'The cloud that flew out glowed for days. Such a glow is called a kilonova, and its light showed that it was full of fresh heavy metals. There may have been several Earths’ weight of gold in it.',
  ],
  perView: true,
  setup(app) {
    view = 'crash'; k = -1; running = true; turn = 0;
    const r = rng(79); out = new Float32Array(MANY * 3); shell = new Float32Array(MANY * 3); heap = new Float32Array(MANY * 3);
    for (let i = 0; i < MANY; i++) { const z = r() * 2 - 1, a = r() * 2 * Math.PI, q = Math.sqrt(1 - z * z), d = 0.35 + 0.65 * r() ** 0.6; out.set([d * q * Math.cos(a), d * z, d * q * Math.sin(a)], i * 3); heap.set([(r() - 0.5) * 2, r() * 2 - 1, (r() - 0.5) * 2], i * 3); }
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 3 });
    const L = app.engine.lines;
    box(CUBE).forEach((p, i) => L.set(`go-b${i}`, { space: 'world', color: '#f0c15a', width: 2, alpha: 0.95, pts: () => (view === 'cube' ? p.map(onStage) : []) }));
    const at = (x: number, y: number): Vec3 => onStage([MAN_X + x * S, y * S - 1, 1]);
    L.set('go-m1', { space: 'world', color: '#ece6d8', width: 2, alpha: 1, pts: () => (view === 'cube' ? [at(-0.35, 0), at(0, 0.85), at(0.35, 0)] : []) });
    L.set('go-m2', { space: 'world', color: '#ece6d8', width: 2, alpha: 1, pts: () => (view === 'cube' ? [at(0, 0.85), at(0, 1.75)] : []) });
    L.set('go-m3', { space: 'world', color: '#ece6d8', width: 2, alpha: 1, pts: () => (view === 'cube' ? [at(-0.45, 1.1), at(0, 1.4), at(0.45, 1.1)] : []) });
    L.set('go-g', { space: 'world', color: '#b8a58c', width: 1.6, alpha: 0.7, pts: () => (view === 'cube' ? [onStage([-1.5, -1, 1]), onStage([1.4, -1, 1])] : []) });
  },
  views: ([['crash', 'The crash of 2017'], ['cube', 'All the gold we have']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => { view = id; k = -1; running = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * (id === 'cube' ? 9.4 : 8), yaw: id === 'cube' ? -Math.PI / 2 + 0.3 : -Math.PI / 2, pitch: id === 'cube' ? 0.12 : 0.6, fov: 45 }, i); } })),
  controls: () => (view === 'cube' ? [
    { type: 'readout', id: 'cube', label: 'Everything ever dug up', value: () => `Every ring, coin and bar in the world would melt into one cube ${Math.round(CUBE)} metres high. It would weigh about ${n(TONNES)} tonnes` },
    { type: 'readout', id: 'made', label: 'And from one crash', value: () => `Three to thirteen times the weight of the whole Earth, all gold. Even the least of that is ${n((3 * EARTH_TONNES) / TONNES / 1e15)} million billion cubes like this` },
    { type: 'readout', id: 'here', label: 'How did it get here?', value: () => 'It drifted among the stars, mixed into the cloud that made the Sun, and so into the Earth. Most sank to the Earth’s core while the Earth was molten. Much of what we dig up may have come later, with falling rocks from space' },
    { type: 'readout', id: 'make', label: 'Can’t we make it?', value: () => 'Yes, a few atoms at a time, in machines that smash atoms together. It costs vastly more than the gold is worth' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The cube and the person are to scale. How much gold there is above ground is an estimate, and so is the crash’s share, which was worked out from the colour of its glow' },
  ] : [
    { type: 'slider', id: 'k', label: 'Time', min: -1, max: 1, step: 0.005, get: () => k, set: (v) => { k = v; running = false; }, format: when },
    { type: 'toggle', id: 'run', label: 'Play', get: () => running, set: (v) => { running = v; if (v && k >= 1) k = -1; } },
    { type: 'readout', id: 'now', label: 'Now', value: () => { const l = left(k), d = days(k); return k < 0 ? `${n(between(l))} km apart, and going round ${n(pitch(l) / 2)} times a second` : d < 0.01 ? 'They touch, and are gone. A flash of gamma rays reached us 1.7 seconds after the ripples' : `A cloud ${n(cloud(d) * 2)} times as wide as the Earth is far from the Sun, ${d < 2 ? 'and blue-hot' : 'cooling to red as the heavy metals in it soak up the blue'}`; } },
    { type: 'readout', id: 'left', label: 'What is left behind?', value: () => 'Probably a black hole, a little under three times as heavy as the Sun' },
    { type: 'readout', id: 'who', label: 'Who saw it?', value: () => 'Three ripple catchers felt it first, and told the world where to look. Within hours telescopes had found the glow, and in the end 70 observatories watched it' },
    { type: 'readout', id: 'else', label: 'Is all gold made like this?', value: () => 'Probably not. Such crashes are rare. Some gold comes from giant flares on magnetars, neutron stars with monstrous magnetism, and some perhaps from odd exploding stars. How much from each is still being argued' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (k < 0 ? 'Star sizes and gap are to scale with each other; the view moves in as they close. The turning is slowed down hugely' : 'The time and the size given are right, for a cloud flying at a quarter of the speed of light. On screen it grows far less than it should') },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; app.engine.marks.marks = []; app.engine.stage.balls = [];
    if (view === 'cube') { app.engine.motes.sets = [{ at: heap, color: '#ffc94a', px: 7, alpha: 0.5 }]; return; }
    if (running && !app.engine.travelling) { k = Math.min(1, k + dt / (k < 0 ? 11 : 9)); if (k >= 1) running = false; turn += dt * (1.2 + 9 * (1 - Math.min(1, -k)) ** 2); }
    if (k < 0) {
      const h = half(), r = (WIDE / (between(left(k)) / 2)) * h, spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 }; app.engine.motes.sets = [];
      app.engine.stage.balls = [0, Math.PI].map((o) => ({ id: 'sun' as const, pos: [h * Math.cos(turn + o), 0, h * Math.sin(turn + o)] as Vec3, r, spin, sun: [9, 9, 9] as Vec3, tint: [0.75, 0.86, 1] as [number, number, number] })); return;
    }
    const size = 0.1 + 1.2 * k ** 0.8; for (let i = 0; i < out.length; i++) shell[i] = out[i]! * size;
    const red = Math.min(1, days(k) / 5), mix = (a: number, b: number) => Math.round(a + (b - a) * red).toString(16).padStart(2, '0');
    app.engine.motes.sets = [{ at: shell, color: `#${mix(150, 255)}${mix(195, 120)}${mix(255, 60)}`, px: 9, alpha: 0.7 - 0.35 * k }];
    if (k < 0.22) app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#eaf2ff', px: 420 * (1 - k / 0.22) + 8 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'cube') return [tag('go-y', 'You', [MAN_X, -1, 1], 16)];
    return k < 0 && k > -0.25 ? [] : k < 0 ? [tag('go-n', 'Neutron star', [half() * Math.cos(turn), 0, half() * Math.sin(turn)], 24)] : k > 0.45 ? [tag('go-c', 'Fresh gold, and much else', [0, -0.1 - 1.2 * k ** 0.8, 0], 12)] : [];
  },
};
