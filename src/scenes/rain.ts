import { muonReach, RAYS, reached, shower, TOP, type Ray, type Shower } from '../core/rain';
import { circle } from '../render/lines';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Stage units for each km, and where the ground is. */
const K = 0.125, LOW = -1.65;
let ray: Ray = RAYS[1];
let seed = 1;
let fall: Shower = shower(ray, seed);
let sets: { first: Float32Array; soft: Float32Array; muon: Float32Array };
let front = 0;
let hold = 0;
let running = true;
let last = 0;
const up = (km: number) => LOW + km * K;
const make = () => { fall = shower(ray, seed); const m = (a: Float32Array) => a.map((v, i) => (i % 3 === 1 ? up(v) : v * K)); sets = { first: m(fall.at.first), soft: m(fall.at.soft), muon: m(fall.at.muon) }; front = 0; hold = 0; };
const high = () => Math.max(0, TOP - front);

export const rain: SceneDef = {
  id: 'rain-from-space', q: null, title: 'Rain from space', question: 'What is raining on us from space?',
  answer: [
    'Cosmic rays: bits of atoms flying at almost the speed of light. They hit the top of our air all the time, from every side. Each one smashes into an atom and sets off a shower of smaller bits, spreading as it falls.',
    'Most of the shower dies out high up. What reaches the ground is mainly muons, like electrons but heavier. About one a second goes through your head. It does you no harm that you would notice.',
    'Victor Hess found them in 1912. He took his instruments up in a balloon, and the higher he went, the stronger the rays became. Many are thought to be flung out by exploding stars. Where the strongest come from is still a mystery.',
  ],
  setup(app) {
    ray = RAYS[1]; seed = 1; running = true; make(); app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); const L = app.engine.lines;
    [0.7, 1.4, 2.1].forEach((r, i) => L.set(`rn-g${i}`, { space: 'world', color: '#8ff0b0', width: 1.4, alpha: 0.5, pts: circle([0, LOW, 0], [0, 1, 0], r).map(onStage) }));
    L.set('rn-a', { space: 'world', color: '#8fb8ff', width: 1, alpha: 0.35, pts: [onStage([-1.7, up(11), 0]), onStage([1.7, up(11), 0])] });
  },
  views: [{ id: 'shower', label: 'Watch a shower', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.12, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'choice', id: 'ray', label: 'Send in', options: RAYS.map((r) => ({ value: r.id, label: r.label })), get: () => ray.id, set: (v) => { ray = RAYS.find((r) => r.id === v)!; make(); app.refresh(); } },
    { type: 'slider', id: 'front', label: 'The front has come down to', min: 0, max: 1, step: 0.002, get: () => Math.min(1, front / fall.end), set: (v) => { front = v * fall.end; running = false; }, format: () => (high() < 0.3 ? 'the ground' : `${high().toFixed(0)} km up`) },
    { type: 'toggle', id: 'run', label: 'Let them rain', get: () => running, set: (v) => { running = v; if (v && front >= fall.end) { seed++; make(); } } },
    { type: 'readout', id: 'colours', label: 'What you see', value: () => 'White: the cosmic ray. Blue: electrons and flashes of light. Gold: muons, which go straight on down' },
    { type: 'readout', id: 'down', label: 'Reaching the ground, in this drawing', value: () => (front < fall.end - 0.5 ? 'Still falling' : `${fall.muons} muons${fall.soft ? ` and ${fall.soft} others` : ', and nothing else'}`) },
    { type: 'readout', id: 'odd', label: 'Muons shouldn’t get here', value: () => `One lives two millionths of a second on average. Even near the speed of light that is only ${Math.round(muonReach() * 1000)} metres. But moving clocks run slow, as Einstein said, so to us they live long enough to cross 15 km or more. Every one that lands is a proof of it` },
    { type: 'readout', id: 'omg', label: 'The strongest ever caught', value: () => 'In 1991, over Utah, one tiny bit of an atom arrived with the punch of a baseball thrown at 100 km an hour. The people who caught it named it the Oh-My-God particle' },
    { type: 'readout', id: 'fly', label: 'And in an airliner?', value: () => 'You sit above most of the air, so many more go through you. A long flight gives you about as much as a chest X-ray' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The heights are right. Each split is made by chance, not by real physics, and a real shower has far more bits: from thousands to billions. The spread is drawn wider than life, and the whole fall takes less than a ten-thousandth of a second' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) { front = Math.min(fall.end, front + dt * 6.5); if (front >= fall.end) { hold += dt; if (hold > 2.5) { seed++; make(); } } }
    const show = (k: 'first' | 'soft' | 'muon') => reached(fall.when[k], front);
    app.engine.motes.sets = [{ at: sets.soft, color: '#7fa8ff', px: 3.4, alpha: ray.id === 'small' ? 0.6 : 0.34, count: show('soft') }, { at: sets.muon, color: '#ffcf6a', px: 4, alpha: 0.7, count: show('muon') }, { at: sets.first, color: '#ffffff', px: 7, alpha: 0.9, count: show('first') }].filter((s) => s.count > 0);
    const i = show('first') - 1; app.engine.marks.marks = i >= 0 && front < fall.when.first.at(-1)! + 0.8 ? [{ pos: onStage([sets.first[i * 3]!, sets.first[i * 3 + 1]!, sets.first[i * 3 + 2]!]), color: '#ffffff', px: 34 }] : [];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return [tag('rn-g', 'The ground', [0, LOW, 2.1], 14), tag('rn-p', 'Where airliners fly', [-1.15, up(11), 0], -10), ...(front > TOP - fall.hit ? [tag('rn-h', `First hit, ${Math.round(fall.hit)} km up`, [0.75, up(fall.hit) + 0.12, 0])] : [])]; },
};
