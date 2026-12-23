import { AROUND, away, CITIES, flat, lean, NEAR_SUN, real, round, shadow } from '../core/eratosthenes';
import { DEG, kmToAu } from '../core/units';
import { rotateAbout, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'two';
let model: 'round' | 'flat' = 'round';
let city = 'alexandria';
let gap = 1100;
let near = 10;
let far = 28;
const n = (v: number, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US');
const here = () => CITIES.find((c) => c.id === city)!;
/** The drawing: north to the right. A ball of this radius, low down; or a flat ground, with km squeezed to fit. */
const R = 1.9, LOW = -1.75, STICK = 0.32, FLOOR = -0.75, LEFT = -1.45, K = 1 / 2050;
const cities = () => (view === 'you' ? [] : model === 'flat' ? [CITIES[0]!, CITIES[1]!, here()] : [CITIES[0]!, here()]);
/** Foot, tip, and end of the shadow. On the ball the shadow lies along the ground beside the stick. */
function stick(degrees: number, x = 0): [Vec3, Vec3, Vec3] {
  if (model === 'flat' && view === 'two') return [[LEFT + x, FLOOR, 0], [LEFT + x, FLOOR + STICK, 0], [LEFT + x + STICK * Math.tan(degrees * DEG), FLOOR, 0]];
  const a = degrees * DEG, s = Math.sin(a), c = Math.cos(a), l = STICK * Math.tan(a);
  return [[R * s, LOW + R * c, 0], [(R + STICK) * s, LOW + (R + STICK) * c, 0], [R * s + l * c, LOW + R * c - l * s, 0]];
}
const sticks = () => (view === 'you' ? [stick(lean(near)), stick(lean(far))] : cities().map((c) => stick(model === 'flat' ? flat(c) : real(c), away(c) * K)));
const SUN: Vec3 = [LEFT, FLOOR + NEAR_SUN * K, 0];
const answer = () => { const d = lean(far) - lean(near); return d < 0.3 ? null : round(gap, d); };

export const measureEarth: SceneDef = {
  id: 'measure-the-earth', q: null, title: 'Measuring the Earth', question: 'How can you measure the Earth with a stick?',
  answer: [
    'Stand a stick upright at noon and measure its shadow. Have a friend far to the north do the same. The two shadows differ, because the ground has curved away between you.',
    'Around 240 BC, Eratosthenes heard that at midsummer noon the Sun shone straight down a well in Syene, in the south of Egypt. In Alexandria, on the same day, a stick did cast a shadow. The Sun was off by a fiftieth of a circle. So the whole Earth must be 50 times as far round as the road between the two.',
    'He was probably within a few percent. We can’t be sure, because nobody knows quite how long his unit, the stadion, was.',
  ],
  perView: true,
  setup(app) {
    view = 'two'; model = 'round'; city = 'alexandria'; gap = 1100; near = 10; far = 28;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4, deepSky: false, galaxy: false });
    const L = app.engine.lines;
    for (let i = 0; i < 3; i++) {
      const one = (f: (s: [Vec3, Vec3, Vec3]) => Vec3[]) => () => { const s = sticks()[i]; return s ? f(s).map(onStage) : []; };
      L.set(`er-ray${i}`, { space: 'world', color: '#f0c15a', width: 1.4, alpha: 0.75, pts: one((s) => [model === 'flat' && view === 'two' ? SUN : [s[1][0], 2.1, 0], s[1], s[2]]) });
      L.set(`er-shade${i}`, { space: 'world', color: '#7fb4ff', width: 5, alpha: 1, pts: one((s) => [s[0], s[2]]) });
      L.set(`er-stick${i}`, { space: 'world', color: '#ffffff', width: 3.5, alpha: 1, pts: one((s) => [s[0], s[1]]) });
      L.set(`er-down${i}`, { space: 'world', color: '#ece6d8', width: 1.2, alpha: 0.6, dashes: 30, pts: one((s) => (model === 'round' || view === 'you' ? [[0, LOW, 0.01], s[0]] : [])) });
    }
    L.set('er-ground', { space: 'world', color: '#8fbf7f', width: 2.5, alpha: 0.9, pts: () => (view === 'two' && model === 'flat' ? [onStage([LEFT - 0.4, FLOOR, 0]), onStage([LEFT + 3.3, FLOOR, 0])] : []) });
    L.set('er-rim', { space: 'world', color: '#9fc4e8', width: 2, alpha: 0.9, pts: () => (view === 'you' || model === 'round' ? Array.from({ length: 121 }, (_, i) => onStage([R * Math.sin(i * 3 * DEG), LOW + R * Math.cos(i * 3 * DEG), 0])) : []) });
  },
  views: ([['two', 'His two sticks'], ['you', 'Do it yourself']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The sticks', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: () => (view === 'two' ? [
    { type: 'choice', id: 'model', label: 'What if the Earth were…', options: [{ value: 'round', label: 'A ball, with the Sun far away' }, { value: 'flat', label: 'Flat, with the Sun close by' }], get: () => model, set: (v) => { model = v as typeof model; } },
    { type: 'choice', id: 'city', label: 'Second stick in', options: CITIES.slice(1).map((c) => ({ value: c.id, label: `${c.name}, ${n(away(c), 2)} km north` })), get: () => city, set: (v) => { city = v; } },
    { type: 'readout', id: 'predict', label: `Shadow of a 1 m stick there${model === 'flat' ? ', if flat' : ''}`, value: () => { const a = model === 'flat' ? flat(here()) : real(here()); return `${shadow(a).toFixed(0)} cm. The Sun is ${a.toFixed(1)}° from straight up`; } },
    { type: 'readout', id: 'verdict', label: 'So?', value: () => (model === 'round' ? `${away(here()) > 0 ? n(away(here())) : 0} km is ${real(here()).toFixed(1)}° of the circle. The whole 360° must be ${n(round(away(here()), real(here())))} km` : city === 'alexandria' ? `Two sticks can’t rule this out. A flat Earth works just as well, with a small Sun only ${n(NEAR_SUN, 2)} km up. Now try a stick farther north` : `Wrong. The real shadow is ${shadow(real(here())).toFixed(0)} cm, not ${shadow(flat(here())).toFixed(0)}. A third stick gives the flat Earth away, and the farther north you go, the worse it gets`) },
    { type: 'readout', id: 'knew', label: 'Did he know it was round?', value: () => 'Yes. Greek scholars had known for a century or more. They had seen the Earth’s round shadow on the eclipsed Moon, and new stars rise as they sailed south. He only wanted the size' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Angles and distances are real, for noon at midsummer. Two things are tidied up: the Sun stood about half a degree from straight up at Syene, and none of the cities lies exactly north of it. The sticks are drawn hundreds of km tall' },
  ] : [
    { type: 'slider', id: 'gap', label: 'How far north your friend is', min: 100, max: 4000, step: 50, get: () => gap, set: (v) => { gap = v; }, format: (v) => `${n(v, 3)} km` },
    { type: 'slider', id: 'near', label: 'Your shadow', min: 0, max: 150, step: 1, get: () => near, set: (v) => { near = v; }, format: (v) => `${v} cm` },
    { type: 'slider', id: 'far', label: 'Your friend’s shadow', min: 0, max: 250, step: 1, get: () => far, set: (v) => { far = v; }, format: (v) => `${v} cm` },
    { type: 'readout', id: 'sum', label: 'Your Earth', value: () => { const a = answer(); return a === null ? 'Your friend’s shadow should be longer than yours, if they are farther from the midday Sun' : `${n(a)} km round. The real one is ${n(AROUND, 5)}, so you are ${Math.abs(a / AROUND - 1) < 0.005 ? 'spot on' : `${Math.abs((a / AROUND - 1) * 100).toFixed(0)}% ${a > AROUND ? 'over' : 'under'}`}`; } },
    { type: 'readout', id: 'how', label: 'How to do it', value: () => 'Each stand a stick 1 metre tall, dead upright on level ground. On the same day, mark the tip of the shadow every few minutes around midday. The shortest shadow is the one to use. Then find out how much farther north one of you is, in km. Any day will do' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'This works for two people on the same side of the midday Sun: say, both in Europe or both in North America. East or west doesn’t matter, only how far north' },
  ]),
  tick(app) {
    const pole: Vec3 = [Math.sin(65.9 * DEG), Math.cos(65.9 * DEG), 0], noon: Vec3 = [-Math.sin(24.1 * DEG), Math.cos(24.1 * DEG), 0];
    app.engine.stage.balls = view === 'two' && model === 'flat' ? [{ id: 'sun', pos: SUN, r: 0.1, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9] }] : [{ id: 'earth', pos: [0, LOW, -0.02], r: R * 0.995, spin: { pole, prime: rotateAbout(noon, pole, -32.9 * DEG) }, sun: [0, 900, 260], ambient: 0.06 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const s = sticks(), names = view === 'you' ? ['You', 'Your friend'] : cities().map((c) => c.name);
    return [...s.map((p, i): Label => ({ key: `er-${i}`, text: names[i]!, dir: sub(onStage(i > 0 && !(view === 'two' && model === 'flat') ? [p[0][0] + 0.42, p[0][1] + 0.12, 0] : p[0]), f.eye), kind: 'place', priority: 110 - i, offset: view === 'two' && model === 'flat' && i === 1 ? 40 : i > 0 && !(view === 'two' && model === 'flat') ? -4 : 20 })).filter((l, i, all) => all.findIndex((m) => m.text === l.text) === i),
      { key: 'er-s', text: view === 'two' && model === 'flat' ? 'A small Sun, close by' : 'Sunlight', dir: sub(onStage(view === 'two' && model === 'flat' ? SUN : [-0.55, 1.7, 0]), f.eye), kind: 'place', priority: 105, offset: -16 }];
  },
};
