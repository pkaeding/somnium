import { AIRS, fall, flap, LEGS, likeJump, steady, timeDown, type Air, type Thing } from '../core/titan';
import { position } from '../core/ephemeris';
import { kmToAu } from '../core/units';
import { norm, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const HIGH = 300, TOP = 1.35, FOOT = -1.25, FAST = 2;
let view = 'fall';
let thing: Thing = 'you';
let running = true;
let last = 0;
let secs = 0;
let where: Air = AIRS[1]!;
let wings = 4;
let up = 0;
let time = 0;
const X = [0, -0.95, 0.95];
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const kmh = (v: number) => `${n(v * 3.6)} km/h`;
const again = () => { secs = 0; };
const y = (down: number) => TOP - ((TOP - FOOT) * Math.min(HIGH, down)) / HIGH;
const lands = (a: Air) => timeDown(thing, a, HIGH);
const can = () => flap(where, wings).watts <= LEGS;
const flyer = (): Vec3 => [0, FOOT + 0.35 + up, 0];
/** Arms and wings beating, as one line from tip to tip. */
const span = (): Vec3[] => { const [, h] = flyer(), w = 0.28 * Math.sqrt(wings), a = 0.45 * Math.sin(time * (can() ? 3.4 : 9)); return [[-w, h + w * a, 0], [-w / 2, h + 0.07 + (w / 2) * a * 0.7, 0], [0, h, 0], [w / 2, h + 0.07 + (w / 2) * a * 0.7, 0], [w, h + w * a, 0]]; };

export const titan: SceneDef = {
  id: 'landing-on-titan', q: null, title: 'Falling on Titan', question: 'Where could you fall from the sky and walk away?',
  answer: [
    'On Titan, Saturn’s biggest moon. Its pull is weaker than our Moon’s, but its air is over four times as thick as ours. Fall from any height you like and you would land no faster than if you had jumped off a garden wall. The speed at which the air stops you going any faster is called terminal velocity, and on Titan it is low.',
    'You could even strap on wings and fly.',
    'It is the only other place we know with rain, rivers and seas. But it is about 180 degrees below zero there. The rain is liquid methane, the stuff in a gas cooker, and the pebbles are made of ice.',
  ],
  perView: true,
  setup(app) {
    view = 'fall'; thing = 'you'; running = true; where = AIRS[1]!; wings = 4; up = 0; time = 0; again();
    app.rate(0);
    const L = app.engine.lines;
    AIRS.forEach((_, i) => {
      L.set(`ti-c${i}`, { space: 'world', color: '#ece6d8', width: 1, alpha: 0.3, dashes: 40, pts: () => (view === 'fall' ? [onStage([X[i]!, TOP, 0]), onStage([X[i]!, FOOT, 0])] : []) });
      L.set(`ti-g${i}`, { space: 'world', color: ['#7fb48a', '#e0a850', '#d0714a'][i]!, width: 4, alpha: 0.9, pts: () => (view === 'fall' ? [onStage([X[i]! - 0.36, FOOT, 0]), onStage([X[i]! + 0.36, FOOT, 0])] : []) });
    });
    L.set('ti-ground', { space: 'world', color: '#c9a063', width: 4, alpha: 0.9, pts: () => (view === 'fly' ? [onStage([-1.5, FOOT, 0]), onStage([1.5, FOOT, 0])] : []) });
    L.set('ti-wings', { space: 'world', color: '#f0c15a', width: 4, alpha: 1, pts: () => (view === 'fly' ? span().map(onStage) : []) });
    L.set('ti-body', { space: 'world', color: '#ece6d8', width: 5, alpha: 1, pts: () => { if (view !== 'fly') return []; const [, h] = flyer(); return [onStage([0, h + 0.05, 0]), onStage([0, h - 0.24, 0])]; } });
    L.set('ti-head', { space: 'world', color: '#ece6d8', width: 3, alpha: 1, pts: () => { if (view !== 'fly') return []; const [, h] = flyer(); return circle([0, h + 0.13, 0], [0, 0, 1], 0.055, { n: 24 }).map(onStage); } });
  },
  views: [
    ...([['fall', 'Drop from 300 metres'], ['fly', 'Try to fly']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
      view = id; again(); up = 0; a.engine.marks.marks = [];
      a.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'Titan', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
    } })),
    { id: 'real', label: 'Fly to Titan', go: (a, i) => { view = 'real'; a.engine.marks.marks = []; a.time(a.today); a.options({ orbits: false, enlarge: 1, only: ['sun', 'saturn', 'titan'], bodyNames: true, starNames: false, deepSky: false, limitMag: 5 }); const d = norm(scale(position('titan', a.today), -1)); a.go({ ...orbitView('titan', kmToAu(2575 * 5), 0, 0), yaw: Math.atan2(-d[2], d[0]) + 0.6, pitch: Math.asin(d[1]) + 0.1 }, i); } },
  ],
  controls: (app) => (view === 'fall' ? [
    { type: 'choice', id: 'thing', label: 'Drop', options: [{ value: 'you', label: 'Yourself, no parachute' }, { value: 'chute', label: 'Yourself, on a parachute' }, { value: 'drop', label: 'A fat raindrop' }], get: () => thing, set: (v) => { thing = v as Thing; again(); app.refresh(); } },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'again', label: 'Drop again', run: () => { again(); running = true; app.refresh(); } }] },
    { type: 'readout', id: 'speed', label: 'Hits the ground at', value: () => AIRS.map((a) => `${a.name} ${kmh(fall(thing, a, lands(a)).v)}`).join(', ') },
    { type: 'readout', id: 'time', label: 'Time to fall', value: () => AIRS.map((a) => `${a.name} ${n(lands(a))} s`).join(', ') },
    { type: 'readout', id: 'like', label: 'On Titan that is like', value: () => { const j = likeJump(steady(thing, AIRS[1]!)); return thing === 'drop' ? 'A slow stroll. Its rain comes down like big snowflakes' : j < 0.3 ? `Stepping off a stair ${n(j * 100)} cm high. You would hardly bend your knees` : `Jumping off something ${n(j)} metres high here. It would hurt, but you could walk away`; } },
    { type: 'readout', id: 'mars', label: 'Why is Mars so bad?', value: () => 'Its air is too thin to slow you much. This is why landing on Mars is so hard: a parachute alone is not enough' },
    { type: 'toggle', id: 'run', label: 'Let it fall', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The fall is worked out from each world’s real pull and air, and runs at twice true speed. It takes you as falling flat, and all drops as round and 5 mm wide. Real drops on Titan may grow bigger, and it does not rain on Mars' },
  ] : view === 'fly' ? [
    { type: 'choice', id: 'where', label: 'Fly on', options: AIRS.map((a) => ({ value: a.id, label: a.name })), get: () => where.id, set: (v) => { where = AIRS.find((a) => a.id === v)!; app.refresh(); } },
    { type: 'slider', id: 'wings', label: 'Your wings', min: 1, max: 12, step: 0.5, get: () => wings, set: (v) => { wings = v; }, format: (v) => `${v} square metres${v === 2 ? ', like a door' : ''}` },
    { type: 'readout', id: 'watts', label: 'To stay up you must work at', value: () => { const w = flap(where, wings).watts; return `${n(w)} watts. A fit person can keep up about ${LEGS}`; } },
    { type: 'readout', id: 'can', label: 'Can you?', value: () => { const f = flap(where, wings); return can() ? `Yes! ${f.watts < 60 ? 'It is no harder than a walk' : 'It is hard work, but you can'}. You need only ${kmh(f.v)} to stay up` : `No. You would have to reach ${kmh(f.v)} and work like ${n(f.watts / LEGS)} people`; } },
    { type: 'toggle', id: 'run', label: 'Flap', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'next', label: 'Somebody will', value: () => 'NASA is building Dragonfly, a flying machine with rotors, the size of a small car. It should leave in July 2028 and reach Titan in 2034, then hop from place to place' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'A simple sum for gliding wings, eight metres forward for each one down, carrying 85 kg. Flapping wastes some work, so think of it as the least you need. It leaves out the suit you would need against the cold' },
  ] : [
    { type: 'readout', id: 'haze', label: 'Why is it so blank?', value: () => 'An orange smog fills the air, made by sunlight breaking up methane. No ordinary camera can see through it. The Cassini craft mapped the ground by radar' },
    { type: 'readout', id: 'sea', label: 'Its seas', value: () => 'Near the north pole lie Kraken Mare, Ligeia Mare and Punga Mare, seas of liquid methane and ethane. Ligeia is about 200 metres deep' },
    { type: 'readout', id: 'huygens', label: 'We have landed there', value: () => 'On 14 January 2005 the Huygens probe came down by parachute in two and a half hours. It hit about as hard as a ball dropped from one metre, slid a little, and sent pictures of rounded pebbles of ice. No craft has landed farther from home' },
    { type: 'readout', id: 'size', label: 'How big', value: () => '5,150 km across: wider than the planet Mercury. It goes round Saturn in 16 days' },
    { type: 'readout', id: 'life', label: 'Could anything live there?', value: () => 'Nothing like us on top: it is far too cold for water. But there is probably a sea of water deep below the ice' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Its place, size and sunlight are real. The ball is plain orange, which is very nearly how it looks to the eye' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (view === 'real' || app.engine.travelling) return;
    if (running) { time += dt; secs += dt * FAST; }
    if (view === 'fall') { app.engine.marks.marks = AIRS.map((a, i) => ({ pos: onStage([X[i]!, y(fall(thing, a, secs).down) + 0.03, 0]), color: thing === 'drop' ? '#9cc4ff' : '#fff2c0', px: thing === 'drop' ? 18 : 30 })); if (Math.min(...AIRS.map(lands)) > 1 && secs > Math.max(...AIRS.map(lands)) + 6) again(); return; }
    app.engine.marks.marks = []; const goal = can() ? 1.6 : 0; if (running) up += (goal + (can() ? 0.12 * Math.sin(time * 1.3) : 0.05 * Math.abs(Math.sin(time * 9))) - up) * Math.min(1, dt * (can() ? 0.9 : 3));
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || view === 'real') return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'fly') return [tag('ti-w', where.name, [0, FOOT, 0], 18)];
    return AIRS.flatMap((a, i) => [tag(`ti-n${i}`, a.name, [X[i]!, FOOT, 0], 16), ...(secs >= lands(a) ? [tag(`ti-d${i}`, kmh(fall(thing, a, lands(a)).v), [X[i]!, FOOT, 0], -22)] : [])]);
  },
};
