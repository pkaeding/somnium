import { A, DAY, LAP, pace, past, path, sunrises, turned, up, wide } from '../core/mercury';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const K = 1.25 / A, BALL = 0.24, ARC = 1.35, FOOT = -0.75, SUN = 0.075;
let view = 'orbit';
let day = 0;
let place = 90;
let running = true;
let last = 0;
const R = Math.PI / 180;
/** The path is an oval with the Sun off its middle. */
const spot = (d: number): Vec3 => { const p = path(d), a = p.angle * R; return [p.au * K * Math.cos(a), 0, -p.au * K * Math.sin(a)]; };
/** Which way the person's head points, seen from above. */
const head = (d: number): Vec3 => { const a = (turned(d) - place + 180) * R; return [Math.cos(a), 0, -Math.sin(a)]; };
const inSky = (d: number): Vec3 => { const z = past(d, place) * R; return [ARC * Math.sin(z), FOOT + ARC * Math.cos(z), 0]; };
const now = () => ((day % DAY) + DAY) % DAY;

export const mercury: SceneDef = {
  id: 'mercurys-backwards-sun', q: null, title: 'Mercury’s backwards Sun', question: 'Where does the Sun rise twice?',
  answer: [
    'On Mercury. Stand in the right place and the Sun comes up, stops, sinks back down, and then rises again, all in one morning. The morning lasts for weeks.',
    'Mercury spins slowly: exactly three turns for every two laps round the Sun. That rhythm is a spin-orbit resonance. So one day there, from noon to noon, lasts 176 Earth days. That is two of its years.',
    'Its path is an oval. When it swings closest to the Sun, at perihelion, it speeds up so much that for about eight days it goes round faster than it turns, and the Sun runs backwards.',
  ],
  perView: true,
  setup(app) {
    view = 'orbit'; day = 0; place = 90; running = true;
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    L.set('mc-path', { space: 'world', color: '#c9bfb0', width: 1.3, alpha: 0.6, pts: () => (view === 'orbit' ? Array.from({ length: 121 }, (_, i) => onStage(spot((i * LAP) / 120))) : []) });
    L.set('mc-you', { space: 'world', color: '#ff7a6b', width: 5, alpha: 1, pts: () => { if (view !== 'orbit') return []; const p = spot(day), h = head(day); return [BALL, BALL + 0.17].map((r) => onStage([p[0] + h[0] * r, 0, p[2] + h[2] * r])); } });
    L.set('mc-ground', { space: 'world', color: '#b8a58c', width: 4, alpha: 0.95, pts: () => (view === 'sky' ? [onStage([-1.6, FOOT, 0]), onStage([1.6, FOOT, 0])] : []) });
    L.set('mc-arc', { space: 'world', color: '#ece6d8', width: 1, alpha: 0.3, dashes: 50, pts: () => (view === 'sky' ? circle([0, FOOT, 0], [0, 0, 1], ARC, { start: [1, 0, 0], from: 0, to: Math.PI }).map(onStage) : []) });
    // The last thirty days, a little inside the arc so that going back shows as a loop.
    L.set('mc-trail', { space: 'world', color: '#f0c15a', width: 2.5, alpha: 0.95, trail: true, pts: () => (view === 'sky' ? Array.from({ length: 61 }, (_, i) => { const d = day - 30 + i / 2, z = past(d, place) * R, r = ARC - 0.1 - 0.004 * (30 - i / 2); return [r * Math.sin(z), FOOT + r * Math.cos(z), 0] as Vec3; }).filter((p) => p[1] >= FOOT).map(onStage) : []) });
  },
  views: ([['orbit', 'From above'], ['sky', 'Stand on Mercury']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; if (id === 'sky') day = place === 0 ? DAY - 25 : -22;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: id === 'orbit' ? 1.15 : 0, fov: 45 }, i);
  } })),
  controls: (app) => [
    { type: 'slider', id: 'day', label: 'Earth days gone by', min: 0, max: 176, step: 0.5, get: () => Math.min(176, now()), set: (v) => { day = v; running = false; }, format: (v) => String(Math.round(v)) },
    { type: 'toggle', id: 'run', label: 'Let the days pass', get: () => running, set: (v) => { running = v; } },
    { type: 'choice', id: 'place', label: 'You are standing where', options: [{ value: '90', label: 'The Sun rises twice, and sets twice' }, { value: '0', label: 'The Sun turns back overhead' }], get: () => String(place), set: (v) => { place = Number(v); if (view === 'sky') day = place === 0 ? DAY - 25 : -22; app.refresh(); } },
    { type: 'readout', id: 'sun', label: 'There, the Sun is', value: () => { const back = pace(day) < 0; return `${up(day, place) ? 'Up' : 'Down: it is night'}${back ? ', and going backwards' : ''}`; } },
    { type: 'readout', id: 'wide', label: 'It looks', value: () => `${wide(day).toFixed(1)} times as wide as from Earth` },
    { type: 'readout', id: 'year', label: 'Older than you think', value: () => `By now ${(now() / LAP).toFixed(1)} Mercury years have passed. In one day there you would have two birthdays` },
    { type: 'readout', id: 'rise', label: 'Sunrises in one day here', value: () => (sunrises(place) === 2 ? 'Two. And at the end of the day, 88 Earth days later, it sets twice as well' : 'One. But at noon the Sun stops, backs up, and goes on') },
    { type: 'readout', id: 'heat', label: 'How hot, how cold?', value: () => 'About 430 °C by day and −180 °C by night. There is no air to carry heat round. Yet there is ice at the poles, in craters where the Sun never shines' },
    { type: 'readout', id: 'wrong', label: 'A long mistake', value: () => 'Until 1965 everyone thought that Mercury always kept one face to the Sun. Then radar showed it turning. Because of the three-to-two rhythm, astronomers had kept seeing the same side' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'orbit' ? 'The path has its true shape and Mercury its true turn and speed. Mercury and the Sun are drawn hugely too big' : 'The Sun’s path is the true one for the equator. Its disc is drawn about seven times too wide. The gold trail is drawn just inside the path, so that you can see where it doubled back') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) day += dt * (view === 'sky' ? (Math.abs(pace(day)) < 1.2 ? 2.2 : 7) : 7);
    if (view === 'orbit') {
      const p = spot(day), h = head(day); app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#fff2c0', px: 90 }];
      app.engine.stage.balls = [{ id: 'mercury', pos: p, r: BALL, spin: { pole: [0, 1, 0], prime: h }, sun: [0, 0, 0], ambient: 0.05 }, { id: 'sun', pos: [0, 0, 0], r: 0.13, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9] }]; return;
    }
    const s = inSky(day), r = SUN * wide(day) / 2.6; app.engine.marks.marks = s[1] > FOOT - r ? [{ pos: onStage(s), color: '#fff2c0', px: 100 }] : [];
    app.engine.stage.balls = s[1] > FOOT - r ? [{ id: 'sun', pos: s, r, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9] }] : [];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'sky') return [tag('mc-e', 'East', [-1.25, FOOT, 0], 18), tag('mc-w', 'West', [1.25, FOOT, 0], 18), ...(up(day, place) ? [] : [tag('mc-n', 'Night', [0, FOOT + 0.6, 0])])];
    const p = spot(day), h = head(day), r = BALL + 0.3; return [tag('mc-y', 'You', [p[0] + h[0] * r, 0, p[2] + h[2] * r])];
  },
};
