import { burst, LAST, oneIn, OUT } from '../core/bang';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 9000, R = 0.5, SPEED = 0.55;
let view = 'side';
let t = 0;
let wide = 5;
let running = true;
let last = 0;
let seed = new Float32Array(0);
let at = new Float32Array(0);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');

export const bang: SceneDef = {
  id: 'brightest-explosion', q: null, title: 'The brightest explosions', question: 'What is the brightest explosion of all?',
  answer: [
    'A gamma-ray burst. In a few seconds it gives out as much energy as the Sun will in its whole life of ten billion years. We can see them from most of the way across the universe.',
    'The long ones happen when a heavy, fast-spinning star falls in on itself and makes a black hole. Two thin jets punch out through the poles at almost the speed of light. If one points at us, we see a flash of gamma rays, light far beyond X-rays.',
    'They were found by mistake. In 1967 American satellites watching for secret nuclear tests saw flashes that did not come from Earth.',
  ],
  setup(app) {
    view = 'side'; t = 0; wide = 5; running = true; const r = rng(1967); seed = new Float32Array(MANY * 3); at = new Float32Array(MANY * 3);
    // For each dot: when it leaves, how far off the axis, and which way round. Half go each way.
    for (let i = 0; i < MANY; i++) seed.set([OUT - 2 + 22 * r() ** 1.3, Math.sqrt(r()), r() * 2 * Math.PI], i * 3);
    app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
  },
  views: [
    { id: 'side', label: 'From the side', go: (a: App, i: boolean) => { view = 'side'; t = 0; running = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.1, fov: 45 }, i); } },
    { id: 'down', label: 'Down the beam', go: (a: App, i: boolean) => { view = 'down'; t = 0; running = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: 0, pitch: 0, fov: 45 }, i); } },
  ],
  controls: () => [
    { type: 'slider', id: 't', label: 'Since the star’s heart gave way', min: 0, max: LAST, step: 0.1, get: () => t, set: (v) => { t = v; running = false; }, format: (v) => `${v.toFixed(0)} second${v.toFixed(0) === '1' ? '' : 's'}` },
    { type: 'toggle', id: 'run', label: 'Let it run', get: () => running, set: (v) => { running = v; if (v && t >= LAST) t = 0; } },
    { type: 'readout', id: 'now', label: 'Now', value: () => (t < 1 ? 'A heavy star, out of fuel. From outside, nothing shows yet' : t < OUT ? 'A black hole has formed deep inside. The jets are boring their way out' : t < 26 ? (view === 'side' ? 'The jets are out. From here, off to the side, you would see no gamma rays at all' : 'A blaze of gamma rays, flickering many times a second') : 'The burst is over. The jets plough on into the gas around, and leave an afterglow for days or weeks') },
    { type: 'slider', id: 'wide', label: 'Half-width of each jet', min: 2, max: 20, step: 0.5, get: () => wide, set: (v) => { wide = v; }, format: (v) => `${v} degrees` },
    { type: 'readout', id: 'chance', label: 'So we see', value: () => `One in about ${n(oneIn(wide))}. All the others point elsewhere, and we never know of them` },
    { type: 'readout', id: 'boat', label: 'The brightest ever seen', value: () => 'It came on 9 October 2022, and is nicknamed the BOAT: brightest of all time. Its light had travelled for 1.9 billion years, and it still disturbed the top of our air. One like that may come once in 10,000 years' },
    { type: 'readout', id: 'short', label: 'Are they all like this?', value: () => 'No. The short ones, under two seconds, come mostly from two neutron stars crashing together, the same crashes that make gold' },
    { type: 'readout', id: 'safe', label: 'Could one hurt us?', value: () => 'Only if it were in our own galaxy and aimed straight at us. Then it could strip away much of the ozone that shields us. It may have happened in the last few hundred million years. No star nearby looks ready to do it' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The jets’ shape and the timing are typical. The star is drawn as a simple ball, the jets far too slow and too short, and gamma rays can’t be seen by eye, so their colour is made up. The flicker is invented, though every real burst has its own' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { t = Math.min(LAST, t + dt * 2); if (t >= LAST) running = false; }
    const swell = t < OUT ? 1 + 0.02 * Math.sin(f.t * 5) : 1 + 0.02 * (t - OUT), slope = Math.tan((wide * Math.PI) / 180); let k = 0;
    for (let i = 0; i < MANY; i++) {
      const d = (t - seed[i * 3]!) * SPEED + 0.05; if (d < R * swell || d > 7.6) continue; const a = seed[i * 3 + 2]!, w = d * slope * seed[i * 3 + 1]!, s = i % 2 ? 1 : -1;
      at[k++] = s * d; at[k++] = w * Math.cos(a); at[k++] = w * Math.sin(a);
    }
    const b = burst(t), dim = t > 26 ? Math.max(0.25, 1 - (t - 26) / 12) : 1, flicker = 0.85 + 0.15 * Math.sin(f.t * 23);
    app.engine.motes.sets = k ? [{ at, color: '#9fc0ff', px: 13, alpha: 0.3 * dim, count: k / 3 }] : [];
    app.engine.stage.balls = [{ id: 'sun', pos: [0, 0, 0], r: R * swell, spin: { pole: [1, 0, 0], prime: [0, Math.cos(f.t), Math.sin(f.t)] }, sun: [9, 9, 9], tint: [0.75 * dim, 0.85 * dim, 1 * dim] }];
    app.engine.marks.marks = app.engine.travelling || b < 0.01 ? [] : view === 'down' ? [{ pos: onStage([R * swell, 0, 0]), color: '#e6eeff', px: 60 + 640 * b * flicker }] : [{ pos: onStage([R * swell, 0, 0]), color: '#dfe9ff', px: 20 + 50 * b }, { pos: onStage([-R * swell, 0, 0]), color: '#dfe9ff', px: 20 + 50 * b }];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling || view !== 'side') return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return [tag('ba-s', t < 1 ? 'A dying star' : 'A black hole, inside', [0, -R * (t > OUT ? 1.7 : 1.1), 0], 20), ...(t > OUT + 4 ? [tag('ba-j', 'Jet', [2, 0.5, 0])] : [])]; },
};
