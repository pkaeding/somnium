import { farNow, gap, heat, moonAt, OVAL, stretch, TRIO } from '../core/io';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'dance';
let laps = 0;
let oval = 1;
let alone = false;
let running = true;
let last = 0;
let spots: { at: Vec3; jet: boolean }[] = [];
let glow: Motes, plume: Motes;
/** Units to a thousand km; and how much too oval the path is drawn. */
const K = 2 / 1070.4, SHOW = 45;
const e = () => OVAL * oval;
const drawn = (i: number, l = laps): Vec3 => { const p = moonAt(i, l, Math.min(0.42, e() * SHOW)); return [p[0] * K, 0, p[2] * K]; };
const RADIUS = 1.05;
/** How far Io is pulled out, far more than life. */
const long = () => 1 + 0.1 * oval + 0.55 * (stretch(laps, e()) - 1) * 8;

export const io: SceneDef = {
  id: 'why-io-erupts', q: null, title: 'The moon that erupts', question: 'Why is Io covered in volcanoes?',
  answer: [
    'Because Jupiter keeps squeezing it. Io is a little bigger than our Moon, and should have gone cold long ago. Instead it has over 400 active volcanoes.',
    'Io’s path is not quite round. When it comes nearer to Jupiter it is stretched more, and when it moves off it relaxes. All that bending heats the rock inside, which is called tidal heating, as a piece of wire gets hot when you bend it back and forth.',
    'Left alone, Io would settle into a round path and cool. But for each lap of Ganymede, Europa makes two and Io makes four. So Europa’s tugs always come at the same place, and keep the path from ever becoming round. Such a rhythm is an orbital resonance.',
  ],
  perView: true,
  setup(app) {
    view = 'dance'; laps = 0.1; oval = 1; alone = false; running = true;
    const d = rng(44); spots = Array.from({ length: 130 }, (_, i) => { const z = 2 * d() - 1, a = 2 * Math.PI * d(), r = Math.sqrt(1 - z * z); return { at: [r * Math.cos(a), z, r * Math.sin(a)] as Vec3, jet: i < 9 }; });
    glow = { at: new Float32Array(130 * 3), color: '#ff7a2a', px: 13, alpha: 1 }; plume = { at: new Float32Array(9 * 60 * 3), color: '#ffd9b0', px: 7, alpha: 0.35 };
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
    const L = app.engine.lines;
    TRIO.forEach((m, i) => L.set(`io-${i}`, { space: 'world', color: m.color, width: 1.4, alpha: 0.6, pts: () => (view !== 'dance' || (alone && i > 0) ? [] : Array.from({ length: 121 }, (_, k) => onStage(drawn(i, (k / 120) * 2 ** i)))) }));
    L.set('io-meet', { space: 'world', color: '#ffffff', width: 2.2, alpha: 0.9, pts: () => (view === 'dance' && !alone && gap(laps) < 14 ? [[0, 0, 0] as Vec3, drawn(1)].map(onStage) : []) });
    L.set('io-round', { space: 'world', color: '#ffffff', width: 1, alpha: 0.35, dashes: 60, pts: () => (view === 'dance' ? circle([0, 0, 0], [0, 1, 0], TRIO[0].far * K).map(onStage) : []) });
    L.set('io-pull', { space: 'world', color: '#f0c15a', width: 1.4, alpha: 0.7, dashes: 24, pts: () => (view === 'squeeze' ? [[-1.95, 0, 0] as Vec3, [-RADIUS * long(), 0, 0] as Vec3].map(onStage) : []) });
  },
  views: ([['dance', 'Three moons in step'], ['squeeze', 'Watch it squeezed']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; running = true; a.engine.marks.marks = []; a.engine.stage.balls = []; a.engine.motes.sets = id === 'squeeze' ? [glow, plume] : [];
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'Io', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 1.2 }, dist: kmToAu(STAGE_KM) * 8.8, yaw: -Math.PI / 2, pitch: id === 'dance' ? 1 : 0.12, fov: 45 }, i);
  } })),
  controls: () => {
    const run = { type: 'toggle' as const, id: 'run', label: 'Keep them moving', get: () => running, set: (v: boolean) => { running = v; } };
    const hot = { type: 'readout' as const, id: 'heat', label: 'Heat inside Io', value: () => { const h = heat(e()); return h < 0.01 ? 'None from squeezing. The volcanoes die out' : `${h < 0.95 ? `${Math.round(h * 100)}% of today’s` : h < 1.05 ? 'As it is today: about 100 million million watts, several times what all of humanity uses' : `${h.toFixed(1)} times today’s`}`; } };
    const only = { type: 'toggle' as const, id: 'alone', label: 'Take Europa and Ganymede away', get: () => alone, set: (v: boolean) => { alone = v; } };
    if (view === 'dance') return [
      only, run,
      { type: 'readout', id: 'beat', label: 'The beat', value: () => TRIO.map((m) => `${m.name}: ${m.days.toFixed(2)} days`).join('. ') },
      { type: 'readout', id: 'meet', label: 'Io and Europa', value: () => (alone ? 'With nobody to push it, Io’s path is slowly becoming round' : gap(laps) < 14 ? 'Lined up now. Europa tugs Io outward' : 'Apart. They line up every 3.5 days, always on this same side') },
      hot,
      { type: 'readout', id: 'three', label: 'Do all three line up?', value: () => 'Never on one side. When any two of them meet, the third is always somewhere else. The French mathematician Laplace worked out why, more than 200 years ago' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Distances from Jupiter are to scale, and so is the beat. Io’s path is drawn ${SHOW} times more oval than it is, or you would not see it. The dashed line is a true circle. The settling, when Io is alone, is hurried: it would really take a very long time` },
    ];
    return [
      { type: 'slider', id: 'oval', label: 'How oval its path is', min: 0, max: 2, step: 0.05, get: () => oval, set: (v) => { oval = v; }, format: (v) => (v === 0 ? 'Quite round' : Math.abs(v - 1) < 0.03 ? 'As it is' : `${v.toFixed(2)} times real`) },
      run, only,
      { type: 'readout', id: 'far', label: 'Distance from Jupiter', value: () => `${(Math.round(farNow(moonAt(0, laps, e())) * 10) * 100).toLocaleString('en-US')} km` },
      { type: 'readout', id: 'tide', label: 'What it does', value: () => 'Each lap of 42 hours, the solid ground rises and falls by up to 100 metres: about as high as a building of 30 floors. The tides in Earth’s solid rock are less than half a metre' },
      hot,
      { type: 'readout', id: 'found', label: 'Who guessed it', value: () => 'Three scientists worked out that Io should be melting inside, and published it just days before Voyager 1 arrived in March 1979. Then Linda Morabito, checking a picture used for steering the spacecraft, saw a plume rising from the edge of Io. They were the first volcanoes seen erupting beyond the Earth' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The change of shape is drawn hundreds of times too big, and the volcanoes are made up. Real plumes reach 300 km or more, a sixth of the way to the middle of Io' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) laps = (laps + dt * (view === 'dance' ? 0.22 : 0.3)) % 4;
    if (alone && running) oval = Math.max(0, oval - dt * 0.12); else if (!alone && view === 'dance') oval = Math.min(1, oval + dt * 0.4);
    const spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 };
    if (view === 'dance') {
      app.engine.stage.balls = [{ id: 'jupiter', pos: [0, 0, 0], r: 69.9 * K, spin, sun: [300, 160, 400], ambient: 0.1 }];
      app.engine.marks.marks = TRIO.flatMap((m, i): Mark[] => (alone && i > 0 ? [] : [{ pos: onStage(drawn(i)), color: m.color, px: i ? 24 : 32 }])); return;
    }
    const k = long(), side = 1 / Math.sqrt(k), h = Math.min(2.2, heat(e()));
    app.engine.stage.balls = [{ id: 'io', pos: [0, 0, 0], r: RADIUS, spin, sun: [260, 180, 420], ambient: 0.12, long: k }];
    glow.alpha = Math.min(1, 0.25 + h * 0.5) * Math.min(1, h * 6); glow.px = 9 + 5 * h; plume.alpha = 0.3 * Math.min(1, h * 2);
    let a = 0, b = 0; const look = sub(f.eye, STAGE_AT), L = Math.hypot(...look);
    spots.forEach((s, i) => {
      const p: Vec3 = [s.at[0] * RADIUS * k, s.at[1] * RADIUS * side, s.at[2] * RADIUS * side], face = (s.at[0] * look[0] + s.at[1] * look[1] + s.at[2] * look[2]) / L;
      if (face > 0.16 && i / spots.length < 0.25 + h * 0.6) glow.at.set(p, 3 * a++);
      // A fountain: up, over and down.
      if (s.jet && face > -0.12) for (let j = 0; j < 60; j++) { const u = (j / 60 + f.t * 0.12) % 1, w = (j * 2.399) % 6.283, up = 1 + 0.2 * Math.min(1.4, h) * 4 * u * (1 - u), out = 0.16 * u, q: Vec3 = [Math.cos(w) * out, Math.sin(w * 1.7) * out, Math.sin(w) * out]; plume.at.set([p[0] * up + q[0], p[1] * up + q[1], p[2] * up + q[2]], 3 * b++); }
    });
    glow.count = a; plume.count = b;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'squeeze') return [tag('io-j', 'To Jupiter', [-1.75, 0, 0], -14)];
    return TRIO.flatMap((m, i) => (alone && i > 0 ? [] : [tag(`io-t${i}`, m.name, drawn(i))]));
  },
};
