import { position, spin } from '../core/ephemeris';
import { crumbs, lap, limit, MIMAS, open, PARTS, SATURN, strewn } from '../core/rings';
import { kmToAu } from '../core/units';
import { add, addScaled, norm, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const U = 0.62 / SATURN, SIZE = 6500, COUNT = { low: 1500, medium: 3000, high: 5000 } as const, ICE = 900, LINE = limit(ICE);
let view = 'near';
let at = 105000;
let hours = 0;
let running = true;
let last = 0;
let year = 2026.97;
let play = false;
let c = crumbs(8, 1);
let dots: Motes = { at: new Float32Array(0), color: '#fff', px: 1, alpha: 1 };
const loose = () => at < LINE;
const when = () => Date.UTC(2000, 0, 1) + (year - 2000) * 365.25 * 86400000;
const n = (v: number, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US');
const fresh = () => { hours = 0; running = true; };
/** From the Earth's side, but near enough to fill the view. */
const fromEarth = (a: App, i: boolean) => { const t = when(); a.time(t); const d = norm(sub(position('earth', t), position('saturn', t))); a.go({ ...orbitView('saturn', kmToAu(SATURN * 40), 0, 0), yaw: Math.atan2(-d[2], d[0]), pitch: Math.asin(d[1]), fov: 11 }, i); };

export const saturnRings: SceneDef = {
  id: 'saturns-rings', q: null, title: 'Saturn’s rings', question: 'What are Saturn’s rings?',
  answer: [
    'Snowballs. Countless lumps of almost pure water ice, from dust up to the size of a house, each going round Saturn on its own path like a tiny moon.',
    'The rings are 270,000 km across, but in most places only about ten metres thick. A sheet of paper as wide as a city would be thicker for its size.',
    'They lie so close to Saturn that its pull on the near side of anything is much stronger than on the far side. A loose moon that strays inside gets pulled to pieces, and the pieces can never gather again. The distance where this starts is the Roche limit. Try it.',
  ],
  perView: true,
  setup(app) {
    view = 'near'; at = 105000; year = 2026.97; play = false; fresh(); c = crumbs(COUNT[app.engine.quality], 4); dots = { at: new Float32Array(3 * c.n), color: '#e9dcc0', px: 7, alpha: 0.5 };
    app.rate(0);
    const L = app.engine.lines, on = (f: () => Vec3[]) => () => (view === 'break' ? f().map(onStage) : []);
    L.set('rg-limit', { space: 'world', color: '#ff7a6b', width: 1.8, alpha: 0.85, dashes: 90, pts: on(() => circle([0, 0, 0], [0, 1, 0], LINE * U)) });
    L.set('rg-in', { space: 'world', color: '#ece6d8', width: 1, alpha: 0.3, pts: on(() => circle([0, 0, 0], [0, 1, 0], PARTS[0][1] * U)) });
    L.set('rg-out', { space: 'world', color: '#ece6d8', width: 1, alpha: 0.3, pts: on(() => circle([0, 0, 0], [0, 1, 0], PARTS[3][2] * U)) });
  },
  views: [
    { id: 'near', label: 'Fly over them', go: (a, i) => { view = 'near'; a.time(a.today); a.engine.motes.sets = []; a.engine.stage.balls = []; a.options({ orbits: false, enlarge: 1, only: ['sun', 'saturn'], bodyNames: false, starNames: false, deepSky: false, limitMag: 5 }); const t = a.today, s = spin('saturn', t), d = norm(sub(scale(position('saturn', t), -1), [0, 0, 0])), up = s.pole[0] * d[0] + s.pole[1] * d[1] + s.pole[2] * d[2] > 0 ? 1 : -1, e = norm(addScaled(addScaled(d, s.pole, 0.55 * up), s.prime, 0.5)); a.go({ ...orbitView('saturn', kmToAu(SATURN * 8.4), 0, 0), yaw: Math.atan2(-e[2], e[0]), pitch: Math.asin(e[1]), fov: 45 }, i); } },
    { id: 'break', label: 'Break up a moon', go: (a, i) => { view = 'break'; fresh(); a.engine.motes.sets = [dots]; a.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'Saturn', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0.6, fov: 45 }, i); } },
    { id: 'tilt', label: 'Year by year', go: (a, i) => { view = 'tilt'; a.engine.motes.sets = []; a.engine.stage.balls = []; a.options({ orbits: false, enlarge: 1, only: ['sun', 'saturn'], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); fromEarth(a, i); } },
  ],
  controls: (app) => (view === 'near' ? [
    { type: 'readout', id: 'gap', label: 'Why is there a dark gap?', value: () => `Crumbs at its inner edge go round every ${lap(PARTS[2][1]).toFixed(1)} hours, exactly twice for each lap of the moon Mimas. So Mimas always tugs them at the same place, and that cleared a path. It is about as wide as the United States` },
    { type: 'readout', id: 'speed', label: 'Do they turn like a wheel?', value: () => `No. The inner edge takes ${lap(PARTS[0][1]).toFixed(1)} hours and the outer edge ${lap(PARTS[3][2]).toFixed(1)}. A solid ring would be torn apart` },
    { type: 'readout', id: 'age', label: 'How old are they?', value: () => 'People still argue. They look too clean to be as old as Saturn: perhaps only 10 to 100 million years, which is younger than the first dinosaurs. Others think that they are old and clean themselves' },
    { type: 'readout', id: 'end', label: 'Will they last?', value: () => 'No. Ice from them rains down on Saturn all the time. In 300 million years or less they may be gone. We are lucky to see them' },
    { type: 'readout', id: 'first', label: 'Who saw them first?', value: () => 'Galileo, in 1610, but his telescope was too weak and he took them for two moons. Christiaan Huygens worked out in 1655 that it was a flat ring' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The rings come from real pictures, at their true size and tilt, with Saturn’s true shadow. They are drawn perfectly flat; the real ones very nearly are' },
  ] : view === 'break' ? [
    { type: 'slider', id: 'at', label: 'Put a loose icy moon at', min: 70000, max: 190000, step: 500, get: () => at, set: (v) => { at = v; fresh(); }, format: (v) => `${n(v)} km` },
    { type: 'readout', id: 'fate', label: 'The moon', value: () => (loose() ? (hours < 25 ? 'Coming apart: its near side runs ahead and its far side lags' : hours < 400 ? 'In pieces, spreading along its path' : 'A ring') : 'Holds together. Its own pull is enough out here') },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'time', label: 'Time since', value: () => `${Math.floor(hours / 24)} days` },
    { type: 'readout', id: 'line', label: 'The red line', value: () => `For loose ice it is about ${n(LINE)} km from the middle of Saturn. Most of the rings lie inside it. Édouard Roche worked it out in 1848` },
    { type: 'readout', id: 'us', label: 'Why doesn’t it pull you apart?', value: () => 'You are held together by something much stronger than your own gravity. So are spacecraft, and small solid moons, which do survive in there' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Each crumb goes round at its true speed. The moon is ${n((2 * SIZE))} km wide, far bigger than any that made the rings, and the crumbs neither bump nor pull on one another` },
  ] : [
    { type: 'slider', id: 'year', label: 'Seen from Earth in', min: 2015, max: 2045, step: 0.05, get: () => year, set: (v) => { year = v; play = false; fromEarth(app, true); }, format: (v) => String(Math.floor(v)) },
    { type: 'toggle', id: 'run', label: 'Run the years', get: () => play, set: (v) => { play = v; } },
    { type: 'readout', id: 'open', label: 'The rings are open by', value: () => { const o = open(when()); return Math.abs(o) < 0.4 ? 'Nothing. We see them edge-on, and they all but vanish' : `${Math.abs(o).toFixed(0)}°. We see their ${o > 0 ? 'north' : 'south'} side`; } },
    { type: 'readout', id: 'why', label: 'Why do they change?', value: () => 'They don’t. Saturn leans like the Earth, and keeps leaning the same way as it goes round the Sun in 29 years. So we look down on it, then level, then up from below' },
    { type: 'readout', id: 'next', label: 'When do they vanish?', value: () => 'They did in March 2025. Next is 15 October 2038. In 1612 this gave Galileo a fright: he wrote to ask whether Saturn had eaten its children' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Saturn and Earth are where they will really be. You are looking from Earth’s direction, but from much closer' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const still = app.engine.travelling;
    if (view === 'break') {
      if (running && !still) hours = Math.min(6000, hours + dt * (hours < 60 ? 9 : 45));
      strewn(c, at, SIZE, hours, loose(), dots.at, U);
      app.engine.stage.balls = [{ id: 'saturn', pos: [0, 0, 0], r: SATURN * U, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [30, 25, 60], ambient: 0.1 }];
    } else if (view === 'tilt' && play && !still) { year += dt * 1.2; if (year > 2045) year = 2015; fromEarth(app, true); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || view === 'tilt') return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(p, f.eye), kind: 'place', priority: 110, offset });
    if (view === 'break') return [tag('rg-l', 'The limit for loose ice', onStage([0, 0, LINE * U]), 12), ...(at > MIMAS - 6000 ? [tag('rg-m', 'Where Mimas is', onStage([-MIMAS * U, 0, 0]), 12)] : [])];
    const o = f.pos.get('saturn')!, s = spin('saturn', f.ms), toEye = norm(sub(f.eye, o)), flat = norm(addScaled(toEye, s.pole, -(toEye[0] * s.pole[0] + toEye[1] * s.pole[1] + toEye[2] * s.pole[2])));
    return PARTS.map(([name, a, b], i) => tag(`rg-${i}`, name, add(o, scale(flat, kmToAu((a + b) / 2)))));
  },
};
