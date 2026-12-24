import { DAY_H, knock, LAP, longDay, overhead, place, POLE, sunUp } from '../core/tipped';
import { kmToAu } from '../core/units';
import { addScaled, cross, norm, perpendicular, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const ORBIT = 1.3, SMALL = 0.28, BIG = 0.85;
let view = 'lap';
let year = 2026.97;
let lat = 60;
let running = true;
let last = 0;
let time = 0;
let weight = 1;
let off = 0.53;
/** Seconds since the throw; below nothing means not thrown. */
let thrown = -1;
const HIT = 1.6, TURN = 2.2;
const at = (): Vec3 => scale(place(year), ORBIT);
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const tilt = () => (knock(weight, off).tilt * ease((thrown - HIT) / TURN) * Math.PI) / 180;
/** The axis now: upright, or tipping toward you after the knock. */
const axis = (): Vec3 => (view === 'lap' ? POLE : [0, Math.cos(tilt()), Math.sin(tilt())]);
const middle = (): Vec3 => (view === 'lap' ? at() : [0, 0, 0]);
const size = () => (view === 'lap' ? SMALL : BIG);
const done = () => thrown > HIT + TURN;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const reset = () => { thrown = -1; };

export const tipped: SceneDef = {
  id: 'uranus-on-its-side', q: null, title: 'The planet on its side', question: 'Why is Uranus lying down?',
  answer: [
    'Most planets spin more or less upright as they go round the Sun. Uranus lies on its side and rolls, with an axial tilt of 98 degrees. Its rings and moons go round its middle, so they are tipped over too.',
    'That makes for very strange seasons. Each pole gets about 42 years of daylight, and then 42 years of night.',
    'Nobody saw how it happened. The best guess is that something at least as big as the Earth crashed into it when it was young, and knocked it over.',
  ],
  perView: true,
  setup(app) {
    view = 'lap'; year = 2026.97; lat = 60; running = true; weight = 1; off = 0.53; time = 0; reset();
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    L.set('ur-path', { space: 'world', color: '#8fe0e8', width: 1.2, alpha: 0.45, pts: () => (view === 'lap' ? circle([0, 0, 0], [0, 1, 0], ORBIT).map(onStage) : []) });
    for (const s of [1, -1]) L.set(`ur-axis${s}`, { space: 'world', color: s < 0 ? '#f0c15a' : '#ece6d8', width: 2.2, alpha: 0.95, pts: () => { const m = middle(), a = axis(), r = size(); return [onStage(addScaled(m, a, s * r * 1.01)), onStage(addScaled(m, a, s * r * 1.55))]; } });
    L.set('ur-ring', { space: 'world', color: '#cfd8dc', width: 1.2, alpha: 0.7, pts: () => circle(middle(), axis(), size() * 2, { start: perpendicular(axis()) }).map(onStage) });
    L.set('ur-lat', { space: 'world', color: '#ff9a6b', width: 2, alpha: 0.95, pts: () => { if (view !== 'lap') return []; const a = (lat * Math.PI) / 180, north = scale(POLE, -1); return circle(addScaled(at(), north, SMALL * 1.01 * Math.sin(a)), north, SMALL * 1.012 * Math.cos(a)).map(onStage); } });
  },
  views: ([['lap', 'Once round the Sun'], ['knock', 'Knock it over']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; reset();
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'Uranus', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * (id === 'lap' ? 8.6 : 8.2), yaw: -Math.PI / 2 + (id === 'lap' ? 0 : 0.75), pitch: id === 'lap' ? 0.55 : 0.18, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'lap' ? [
    { type: 'slider', id: 'year', label: 'Year', min: 1986, max: 2070, step: 0.1, get: () => year, set: (v) => { year = v; running = false; }, format: (v) => String(Math.floor(v)) },
    { type: 'toggle', id: 'run', label: 'Let the years run', get: () => running, set: (v) => { running = v; } },
    { type: 'slider', id: 'lat', label: 'Stand on the red line', min: 0, max: 90, step: 1, get: () => lat, set: (v) => { lat = v; }, format: (v) => (v === 0 ? 'On the equator' : v === 90 ? 'At the north pole' : `${v}° north`) },
    { type: 'readout', id: 'sun', label: 'There, the Sun', value: () => { const s = sunUp(Math.min(89.9, lat), year); return s === 1 ? 'Never sets this year' : s === 0 ? 'Never rises this year' : `Is up for ${(s * DAY_H).toFixed(1)} hours of each ${DAY_H.toFixed(0)}-hour day`; } },
    { type: 'readout', id: 'long', label: 'Its longest day there', value: () => { const y = longDay(Math.min(89.9, lat)); return y < 0.5 ? 'An ordinary one. The Sun rises and sets all year' : `About ${n(y)} years without a sunset, and as long without a sunrise`; } },
    { type: 'readout', id: 'over', label: 'Which end faces the Sun?', value: () => { const o = overhead(year); return Math.abs(o) < 15 ? 'Neither. It is side-on, with day and night all over' : `The ${o > 0 ? 'north' : 'south'} end${Math.abs(o) > 75 ? ', almost straight on' : ''}`; } },
    { type: 'readout', id: 'visit', label: 'The only visit', value: () => 'Voyager 2 flew past on 24 January 1986, with the south pole pointing at the Sun. Half the planet was in a night that would last decades, so it never saw the clouds there' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The lean, the lap and the dates are right to a year or so, with the path drawn as a circle. Uranus is enormously too big for its path. North is the astronomers’ north; by the way it spins you could just as well call it south' },
  ] : [
    { type: 'slider', id: 'weight', label: 'Throw something as heavy as', min: 0.1, max: 3, step: 0.1, get: () => weight, set: (v) => { weight = v; reset(); }, format: (v) => (v === 1 ? 'The Earth' : `${v.toFixed(1)} Earths`) },
    { type: 'slider', id: 'off', label: 'How far off centre', min: 0, max: 0.95, step: 0.01, get: () => off, set: (v) => { off = v; reset(); }, format: (v) => (v === 0 ? 'Dead centre' : `${Math.round(v * 100)}% of the way to the edge`) },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'throw', label: 'Throw it', run: () => { thrown = 0; app.refresh(); } }, { id: 'reset', label: 'Stand it up again', run: () => { reset(); app.refresh(); } }] },
    { type: 'readout', id: 'lean', label: 'Uranus leans', value: () => { if (!done()) return thrown < 0 ? 'Not at all, yet' : 'Wait for it'; const k = knock(weight, off); return `${k.tilt.toFixed(0)}°. ${Math.abs(k.tilt - 97.8) < 5 ? 'That is just how it lies today' : 'The real one leans 98°'}`; } },
    { type: 'readout', id: 'day', label: 'Its day is', value: () => `${(done() ? knock(weight, off).hours : knock(weight, 0).hours).toFixed(0)} hours${done() ? '. The real one is 17' : ''}` },
    { type: 'readout', id: 'centre', label: 'Why aim off centre?', value: () => 'Push a door at its hinge and nothing turns. Push at the handle and it swings. A hit through the middle can’t change how a planet spins' },
    { type: 'readout', id: 'moons', label: 'A puzzle', value: () => 'The moons are tipped as well, though a crash would not have moved them. Perhaps the crash threw out a disc of rubble round the tipped planet, and today’s moons grew from that' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The turning force is added up properly, but we had to guess how the young planet spun, and which way the blow came. We chose guesses that can end up like today. Other guesses need other blows, and some studies need two' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (app.engine.travelling) { /* wait */ } else { time += dt; if (view === 'lap' && running) { year += dt * 3; if (year > 2070) year -= LAP; } if (thrown >= 0) thrown += dt; }
    const a = axis(), x = perpendicular(a), y = cross(a, x), q = time * 0.8, prime = norm(addScaled(scale(x, Math.cos(q)), y, Math.sin(q)));
    const ball = { id: 'uranus' as const, pos: middle(), r: size(), spin: { pole: a, prime }, sun: (view === 'lap' ? [0, 0, 0] : [40, 30, 60]) as Vec3, ambient: 0.06 };
    if (view === 'lap') { app.engine.stage.balls = [ball, { id: 'sun', pos: [0, 0, 0], r: 0.14, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9] }]; app.engine.marks.marks = []; return; }
    const r = (BIG / 3.98) * weight ** 0.27, k = off * BIG, sooner = Math.max(0, thrown), from: Vec3 = [2.2 - (2.2 / HIT) * sooner, 0.766 * k, 0.643 * k];
    app.engine.stage.balls = thrown < HIT ? [ball, { id: 'mercury', pos: from, r, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [40, 30, 60], ambient: 0.06 }] : [ball];
    const glow = thrown > HIT - 0.25 ? Math.max(0, 1 - (thrown - HIT) / 2.4) : 0;
    app.engine.marks.marks = glow > 0 ? [{ pos: onStage([0.5 * BIG, 0.9 * k, 0.8 * k]), color: '#ffd9a0', px: 260 * glow * Math.min(1, weight ** 0.33), alpha: Math.min(1, glow) }] : [];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    const m = middle(), r = size(); if (view === 'knock') return thrown < 0 ? [tag('ur-u', 'Young Uranus', [0, -BIG, 0], 18)] : [];
    return [tag('ur-n', 'North', addScaled(m, POLE, -r * 1.7)), tag('ur-s', 'South', addScaled(m, POLE, r * 1.7)), tag('ur-y', String(Math.floor(year)), [0, 0, 0], 26)];
  },
};
