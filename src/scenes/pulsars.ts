import { beam, clicks, crabIn, engraved, flash, MAP, PULSARS, RADIUS_KM, rim, spinHz, TILT, us, type Beacon, type Pulsar } from '../core/pulsars';
import { lbToWorld } from '../core/frames';
import { DEG, kmToAu } from '../core/units';
import { scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { play } from '../ui/play';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

/** Seconds for one turn, as drawn. */
const SHOWN = 3;
const SPAN = 3;
let view = 'light';
let star: Pulsar = PULSARS[0]!;
let seen = TILT / DEG;
let turn = 0;
let playing = true;
let last = 0;
let drawn = '';
let beacon: Beacon = MAP[6]!;
const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const inBeam = () => Math.min(Math.abs(seen - TILT / DEG), Math.abs(180 - seen - TILT / DEG)) < 14;
const often = (p: Pulsar) => (p.period > 1 ? `Once every ${num(p.period, 3)} seconds` : `${num(spinHz(p), 3)} times a second`);
/** Plaque lengths run from 1 to 56, with the centre of the galaxy at 100. */
const tip = (b: { l: number; b: number; reach: number }): Vec3 => scale(lbToWorld(b.l, b.b), 1 + b.reach * 0.1);
const CENTRE = { l: 0, b: 0, reach: 100 };

function chart(app: App): void {
  app.chart(view === 'map' ? null : { title: 'What we see from Earth', alt: inBeam() ? 'A flat line with a sharp spike each time a beam sweeps past us' : 'A flat line. No beam ever points our way', height: 130, lift: true, draw: (c) => drawRecord(c, {
    from: -SPAN, to: 0, cursor: 0, ticks: [-3, -2, -1, 0], tick: (t) => (t ? `${-t} turn${t === -1 ? '' : 's'} ago` : 'now'), rows: [
      { name: 'Brightness', color: '#8fc7ff', value: (t) => flash(turn + t, seen * DEG), say: () => (inBeam() ? '' : 'nothing'), range: [0, 1.1] }] }) });
}

export const pulsars: SceneDef = {
  id: 'pulsars', q: null, title: 'Spinning stars', question: 'What are the lighthouses of the sky?',
  answer: [
    'Pulsars: the crushed hearts of exploded stars, still spinning. Each packs more than the mass of the Sun into a ball as wide as a city. Beams of radio waves pour from its magnetic poles, and as it turns they sweep round like a lighthouse.',
    'If a beam happens to cross Earth, we catch a flash on every turn. If it misses, we never know the star is there.',
    'The first was found in 1967 by Jocelyn Bell Burnell, a student at Cambridge. Its ticks were so steady that for a while the team half joked it might be a message. The Nobel Prize for the discovery went to her supervisor and a colleague, and not to her.',
    'Press Listen to turn the flashes into clicks. Slow ones tick. Faster than about twenty a second, your ear stops hearing clicks and hears a note instead.',
    'Because each one has its own beat, pulsars can mark a place. The Voyager records carry a map that shows where the Sun is among fourteen of them.',
  ],
  perView: true,
  setup(app) {
    star = PULSARS[0]!; seen = TILT / DEG; turn = 0; playing = true; drawn = ''; beacon = MAP[6]!;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, constellations: false, galaxy: false, limitMag: 4.5 });
    const L = app.engine.lines, light = (pts: () => Vec3[]) => () => (view === 'light' ? pts().map(onStage) : []), map = (pts: () => Vec3[]) => () => (view === 'map' ? pts().map(onStage) : []);
    L.set('pul-axis', { space: 'world', color: '#a39f97', width: 1.5, alpha: 0.8, dashes: 14, pts: light(() => [[0, -3, 0], [0, 3, 0]]) });
    L.set('pul-us', { space: 'world', color: '#f0c15a', width: 2, alpha: 0.9, pts: light(() => [scale(us(seen * DEG), 1.2), scale(us(seen * DEG), 4)]) });
    L.set('pul-ring', { space: 'world', color: '#8fc7ff', width: 1.2, alpha: 0.35, pts: light(() => circle([0, Math.cos(TILT) * 4, 0], [0, 1, 0], Math.sin(TILT) * 4)) });
    // Loops of the magnetic field, carried round with the star.
    for (let i = 0; i < 6; i++) L.set(`pul-f${i}`, { space: 'world', color: '#7d8fe0', width: 1.2, alpha: 0.4, pts: light(() => {
      const m = beam(turn), a = turn * 2 * Math.PI, e: Vec3 = [Math.cos(TILT) * Math.cos(a), -Math.sin(TILT), Math.cos(TILT) * Math.sin(a)], o: Vec3 = [-Math.sin(a), 0, Math.cos(a)], q = (i * Math.PI) / 3;
      return Array.from({ length: 41 }, (_, k): Vec3 => { const t = 0.55 + (k / 40) * (Math.PI - 1.1), r = 3.6 * Math.sin(t) ** 2, s = r * Math.sin(t), c = r * Math.cos(t); return [0, 1, 2].map((x) => m[x]! * c + (e[x]! * Math.cos(q) + o[x]! * Math.sin(q)) * s) as unknown as Vec3; });
    }) });
    MAP.forEach((b, i) => L.set(`pul-m${i}`, { space: 'world', color: '#f0c15a', width: 2, alpha: 0.75, pts: map(() => (b === beacon ? [] : [[0, 0, 0], tip(b)])) }));
    L.set('pul-pick', { space: 'world', color: '#ffffff', width: 4, alpha: 1, pts: map(() => [[0, 0, 0], tip(beacon)]) });
    L.set('pul-gc', { space: 'world', color: '#8fc7ff', width: 1.5, alpha: 0.7, dashes: 40, pts: map(() => [[0, 0, 0], tip(CENTRE)]) });
  },
  views: [
    { id: 'light', label: 'The lighthouse', go: (a, i) => { view = 'light'; drawn = ''; a.engine.pulsar.visible = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'A pulsar', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 2 }, dist: kmToAu(STAGE_KM) * 19 * (a.engine.width < a.engine.height ? 1.5 : 1), yaw: -Math.PI / 2, pitch: 0.2, fov: 45 }, i); } },
    { id: 'map', label: 'The map to Earth', go: (a, i) => { view = 'map'; drawn = ''; a.engine.pulsar.visible = false; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 2 }, dist: kmToAu(STAGE_KM) * 24 * (a.engine.width < a.engine.height ? 1.4 : 1), yaw: Math.PI, pitch: 1.05, fov: 45, pole: 'galactic' }, i); } },
  ],
  controls: (app) => (view === 'light' ? [
    { type: 'choice', id: 'star', label: 'Which one', options: PULSARS.map((p) => ({ value: p.id, label: p.name })), get: () => star.id, set: (v) => { star = PULSARS.find((p) => p.id === v)!; } },
    { type: 'readout', id: 'spin', label: 'It turns', value: () => often(star) },
    { type: 'buttons', id: 'hear', label: 'Hear it', actions: [{ id: 'listen', label: 'Listen', run: () => { play(clicks(star)); app.toast(star.period > 4 ? 'One click, then more than a minute of silence.' : star.period < 0.045 ? 'So fast that the clicks run together into a note.' : 'One click for each flash.'); } }] },
    { type: 'readout', id: 'about', label: 'About it', value: () => star.text },
    { type: 'slider', id: 'seen', label: 'Where Earth is', min: 0, max: 90, step: 1, get: () => seen, set: (v) => { seen = v; drawn = ''; }, format: (v) => (v < 3 ? 'over its pole' : v > 87 ? 'over its equator' : `${v.toFixed(0)}° from its pole`) },
    { type: 'readout', id: 'flash', label: 'From there', value: () => (inBeam() ? 'The beam sweeps over us. One flash every turn' : 'The beams always miss us. We would never know it was there') },
    { type: 'toggle', id: 'run', label: 'Keep it turning', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'rim', label: 'Its surface', value: () => `About ${RADIUS_KM * 2} km across. A spot on its equator moves at ${rim(star) > 0.001 ? `${num(rim(star) * 100)}% of the speed of light` : `${num(rim(star) * 299792.458)} km a second`}` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The picture turns once in ${SHOWN} seconds, which is ${star.period < SHOWN * 0.9 ? `${num(SHOWN / star.period)} times too slow` : star.period > SHOWN * 1.1 ? `${num(star.period / SHOWN)} times too fast` : 'about right'}. The clicks run at the true speed. They are made from its measured beat, not recorded. The tilt of the beams is typical, not measured, and real beams can’t be seen from the side` },
  ] : [
    { type: 'choice', id: 'beacon', label: 'Pick a line', options: MAP.map((b) => ({ value: b.name, label: b.name })), get: () => beacon.name, set: (v) => { beacon = MAP.find((b) => b.name === v)!; } },
    { type: 'readout', id: 'code', label: 'What is engraved on it', value: () => engraved(beacon) },
    { type: 'readout', id: 'means', label: 'What it says', value: () => `One turn takes ${beacon.period.toFixed(9)} seconds, written in ones and zeros. The unit is one flip of a hydrogen atom, which anyone, anywhere, could measure` },
    { type: 'readout', id: 'how', label: 'How to read the map', value: () => 'The long dashed line points to the centre of the galaxy. The others point to pulsars, longer for farther. Find stars with those beats, and there is only one place where the lines meet: here' },
    { type: 'readout', id: 'date', label: 'It is dated, too', value: () => `Pulsars slow down as they age. The map gives the Crab ${(MAP[6]!.period * 1000).toFixed(2)} thousandths of a second. Now it takes about ${(crabIn(new Date(app.today).getUTCFullYear()) * 1000).toFixed(2)}. Whoever finds the map can tell when it was made` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The directions are measured, and the beats are as engraved. The lengths follow the map, with a little added so the shortest can be seen. The map’s distances were guesses made about 1970, and several have proved wrong' },
  ]),
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const lab = (key: string, text: string, p: Vec3, priority: number, offset = 4): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority, offset });
    if (view === 'light') return [lab('pul-l', 'To Earth', scale(us(seen * DEG), 4), 98, -26), lab('pul-a', 'Spins about this line', [0, -3.4, 0], 90)];
    return [lab('pul-s', 'The Sun', [0, 0, 0], 99, 8), lab('pul-c', 'To the centre of the galaxy', tip({ ...CENTRE, reach: 62 }), 98), ...MAP.map((b, i) => ({ ...lab(`pul-n${i}`, b.name, scale(tip(b), 1.06), b === beacon ? 97 : 60 + b.reach / 10, -8), kind: b === beacon ? 'place' as const : 'star' as const }))];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing) turn += dt / SHOWN;
    app.engine.pulsar.turn = turn;
    const key = `${view}/${Math.round(turn * 24)}/${seen}`;
    if (key !== drawn) { drawn = key; chart(app); }
    const lit = view === 'light' ? flash(turn, seen * DEG) : 0;
    app.engine.marks.marks = view === 'map' ? [{ pos: STAGE_AT, color: '#ffd98a', px: 18 }] : [{ pos: onStage(scale(us(seen * DEG), 4)), color: '#6fa8ff', px: 12 + 34 * lit }];
  },
};
