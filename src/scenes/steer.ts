import { position } from '../core/ephemeris';
import { probe, probeState } from '../core/probes';
import { magFrom, starPos } from '../core/stars';
import { echo, recognise, shift } from '../core/steer';
import { KM_PER_AU, kmToAu } from '../core/units';
import { add, addScaled, cross, dot, len, norm, scale, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'stars';
let pick = 0;
let solved = false;
let who = 'mars';
let sent = 0;
let running = true;
let last = 0;
let list: { index: number; name: string; dir: Vec3 }[] = [];
let trio: [number, number, number] = [0, 1, 2];
const A: Vec3 = [-1.1, 0, 0], B: Vec3 = [1.15, 0.25, 0], LAP = 5;
const n = (v: number, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US');
const TURNS = [3, 11, 24, 37, 8, 45, 19, 30];
/** Sixty bright stars, as a star camera's list would hold. */
const book = (app: App) => { const e = app.engine, c = e.catalog; list = e.meta.named.filter((s) => s.proper).map((s) => ({ index: s.index, name: s.name, mag: magFrom(c, s.index, [0, 0, 0]), dir: norm(starPos(c, s.index)) })).sort((x, y) => x.mag - y.mag).filter((s, i, l) => !l.slice(0, i).some((o) => dot(o.dir, s.dir) > 0.99998)).slice(0, 60); };
const point = () => { const i = TURNS[pick % TURNS.length]!, near = list.map((s, k) => ({ k, d: dot(s.dir, list[i]!.dir) })).filter((s) => s.k !== i && s.d < 0.9985).sort((x, y) => y.d - x.d).slice(0, 6); let best = 0; for (const a of near) for (const b of near) { if (a.k >= b.k) continue; const u = sub(list[a.k]!.dir, list[i]!.dir), v = sub(list[b.k]!.dir, list[i]!.dir), w = sub(u, v), fat = len(cross(u, v)) / Math.max(len(u), len(v), len(w)) ** 2; if (fat > best) { best = fat; trio = [i, a.k, b.k]; } } };
const middle = () => norm(trio.reduce<Vec3>((s, k) => add(s, list[k]!.dir), [0, 0, 0]));
/** Turned by a strange angle, so that the sky is no help at first sight. */
const look = (app: App, i: boolean) => { const m = middle(), wide = Math.max(...trio.map((k) => Math.acos(Math.min(1, dot(m, list[k]!.dir))))) * (180 / Math.PI), side = norm([Math.sin(pick * 2.1), Math.cos(pick * 2.1), 0.4]); app.go(skyView(app.today, m, side, Math.min(85, Math.max(24, wide * 3.2))), i); };
const FAR = [{ id: 'moon', label: 'A craft at the Moon' }, { id: 'mars', label: 'A craft at Mars' }, { id: 'v1', label: 'Voyager 1' }];
/** Km away and km/s going away, today. */
function away(app: App): { km: number; kms: number } {
  const at = (t: number): number => len(sub(who === 'v1' ? probeState(probe('v1'), t)!.r : position(who === 'moon' ? 'moon' : 'mars', t), position('earth', t))) * KM_PER_AU, t = app.today; return { km: at(t), kms: (at(t + 3600000) - at(t - 3600000)) / 7200 };
}
const spell = (s: number) => (s < 90 ? `${s.toFixed(1)} seconds` : s < 5400 ? `${(s / 60).toFixed(1)} minutes` : `${(s / 3600).toFixed(1)} hours`);

export const steer: SceneDef = {
  id: 'how-spacecraft-steer', q: null, title: 'Finding your way in space', question: 'How does a spacecraft know where it is?',
  answer: [
    'There are no signposts out there, and satellite navigation works only near the Earth. A spacecraft has to answer two questions: which way am I facing, and where am I?',
    'For the first it looks at the stars. A small camera, the star tracker, takes a picture, measures the gaps between the bright dots, and looks them up in a list. A few stars are enough, because no other group has quite the same gaps.',
    'For the second it needs help from home. A big dish on Earth, one of NASA’s Deep Space Network, sends a signal, the craft sends it straight back, and we time the echo. Light always goes at the same speed, so the time gives the distance.',
  ],
  perView: true,
  setup(app) {
    view = 'stars'; pick = 0; solved = false; who = 'mars'; sent = 0; running = true; book(app); point();
    app.rate(0);
    const L = app.engine.lines;
    [[0, 1], [1, 2], [2, 0]].forEach(([a, b], i) => L.set(`st-${i}`, { space: 'sky', color: '#f0c15a', width: 1.8, alpha: 0.9, dashes: 40, pts: () => (view === 'stars' ? [list[trio[a!]!]!.dir, norm(add(list[trio[a!]!]!.dir, list[trio[b!]!]!.dir)), list[trio[b!]!]!.dir] : []) }));
    L.set('st-way', { space: 'world', color: '#7fb4ff', width: 1.2, alpha: 0.4, dashes: 80, pts: () => (view === 'echo' ? [A, B].map(onStage) : []) });
  },
  views: [
    { id: 'stars', label: 'Which way am I facing?', go: (a, i) => { view = 'stars'; a.engine.stage.balls = []; a.engine.marks.marks = []; a.options({ orbits: false, ground: false, atmosphere: false, constellations: solved, constellationNames: false, starNames: false, bodyNames: false, only: ['sun'], limitMag: 5.5, deepSky: false, galaxy: false }); look(a, i); } },
    { id: 'echo', label: 'How far away am I?', go: (a, i) => { view = 'echo'; sent = 0; running = true; a.options({ orbits: false, constellations: false, constellationNames: false, starNames: false, bodyNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The signal', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0.1, fov: 45 }, i); } },
  ],
  controls: (app) => (view === 'stars' ? [
    { type: 'readout', id: 'gaps', label: 'The gaps it measures', value: () => ([[0, 1], [1, 2], [2, 0]] as const).map(([a, b]) => `${((Math.acos(dot(list[trio[a]]!.dir, list[trio[b]]!.dir)) * 180) / Math.PI).toFixed(2)}°`).join(', ') },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'solve', label: 'Look them up', run: () => { solved = true; app.options({ constellations: true }); app.refresh(); } }, { id: 'next', label: 'Tumble somewhere else', run: () => { pick++; solved = false; point(); app.options({ constellations: false }); look(app, false); app.refresh(); } }] },
    { type: 'readout', id: 'found', label: 'The answer', value: () => { if (!solved) return 'Do you know these three? The camera has to work it out from the gaps alone'; const got = recognise([list[trio[0]]!.dir, list[trio[1]]!.dir, list[trio[2]]!.dir], list.map((s) => s.dir)); return got ? `${got.map((k) => list[k]!.name).join(', ')}. Out of 34,220 possible threes, only this one fits` : 'More than one group fits. It would need a fourth star'; } },
    { type: 'readout', id: 'old', label: 'An old trick', value: () => 'Sailors did the same. The Apollo crews lined up stars by hand, through a small telescope in the wall of their ship' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The gaps are real, and the search really tries every group from 60 bright stars. Real cameras keep thousands of fainter stars, use more than three at once, and do it several times a second' },
  ] : [
    { type: 'choice', id: 'who', label: 'Call', options: FAR.map((x) => ({ value: x.id, label: x.label })), get: () => who, set: (v) => { who = v; sent = 0; } },
    { type: 'toggle', id: 'run', label: 'Send the signal', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'time', label: 'There and back takes', value: () => spell(echo(away(app).km)) },
    { type: 'readout', id: 'dist', label: 'So it is', value: () => `${n(away(app).km)} km away. Good stations can time an echo well enough to get this right to a few metres` },
    { type: 'readout', id: 'tone', label: 'And how fast?', value: () => { const { kms } = away(app), s = shift(kms, 8400); return `The note it sends comes back ${s < 0 ? 'lower' : 'higher'}, by ${n(Math.abs(s) / 1000)} thousand cycles a second in 8,400 million. So the gap between us is ${kms > 0 ? 'growing' : 'shrinking'} by ${n(Math.abs(kms))} km a second`; } },
    { type: 'readout', id: 'dishes', label: 'Who is listening?', value: () => 'NASA has great dishes in California, Spain and Australia, about a third of the way round the world from each other. As the Earth turns, one of them can always hear' },
    { type: 'readout', id: 'next', label: 'Could it do without us?', value: () => 'Perhaps. Some dead stars flash as steadily as clocks. In 2017 a test on the Space Station used them to find where it was, to within about 7 km, with no help from the ground' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Distance and speed are the real ones on the day this page is set to. The signal is speeded up${who === 'moon' ? ' or slowed down' : ''} to take ${LAP} seconds, and the picture is not to scale` },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'stars') { app.engine.marks.marks = app.engine.travelling ? [] : trio.map((k) => ({ pos: addScaled(f.eye, list[k]!.dir, 10), color: '#f0c15a', px: 26, ring: true })); return; }
    if (running && !app.engine.travelling) sent = (sent + dt / LAP) % 1.12;
    const u = Math.min(1, sent), there = u < 0.5, k = there ? u * 2 : 2 - u * 2, p = add(A, scale(sub(B, A), k));
    app.engine.stage.balls = [{ id: 'earth', pos: [A[0] - 0.3, 0, 0], r: 0.3, spin: { pole: [0, 1, 0], prime: [0.4, 0, 0.9] }, sun: [10, 14, 40], ambient: 0.1 }, ...(who === 'v1' ? [] : [{ id: who === 'moon' ? 'moon' as const : 'mars' as const, pos: [B[0] + 0.28, B[1] - 0.12, -0.2] as Vec3, r: 0.17, spin: { pole: [0, 1, 0] as Vec3, prime: [0, 0, 1] as Vec3 }, sun: [10, 14, 40] as Vec3, ambient: 0.1 }])];
    app.engine.marks.marks = [{ pos: onStage(B), color: '#ffffff', px: 18 }, { pos: onStage(p), color: there ? '#f0c15a' : '#9be28c', px: 34 }, ...[1, 2, 3].map((j) => ({ pos: onStage(add(A, scale(sub(B, A), Math.max(0, Math.min(1, k - (there ? 1 : -1) * j * 0.025))))), color: there ? '#f0c15a' : '#9be28c', px: 24 - j * 5, alpha: 0.6 - j * 0.14 }))];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    if (view === 'stars') return trio.map((k, i) => ({ key: `st-n${i}`, text: solved ? list[k]!.name : '?', dir: list[k]!.dir, kind: 'place', priority: 110, offset: 16 }));
    const tag = (key: string, text: string, at: Vec3, offset: number): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    return [tag('st-e', 'Earth', [A[0] - 0.3, -0.3, 0], 10), tag('st-c', 'The craft', B, -22), tag('st-s', sent < 0.5 ? 'Are you there?' : 'Here I am', add(A, scale(sub(B, A), Math.min(1, sent) < 0.5 ? sent * 2 : 2 - Math.min(1, sent) * 2)), 20)];
  },
};
