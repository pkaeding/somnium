import { FLOW, stopped, through, TRIP } from '../core/ghosts';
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

let view = 'through';
let night = false;
let running = true;
let last = 0;
let secs = 0;
let hits = 0;
let glow = 0;
let where: Vec3 = [0, 0, 0];
const COUNT = 420, d = rng(9);
const HAND = 0.0001;
const set: Motes = { at: new Float32Array(3 * COUNT), color: '#bff0ff', px: 7, alpha: 0.8 };
const lanes = Array.from({ length: COUNT }, () => [d(), 2 * d() - 1, 2 * d() - 1] as const);
const n = (v: number, k = 2): string => { for (const [m, s] of [[1e24, 'trillion trillion'], [1e18, 'billion billion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) if (v >= m) return `${Number((v / m).toPrecision(k)).toLocaleString('en-US')} ${s}`; return Math.round(v).toLocaleString('en-US'); };
const TANK = { r: 0.95, h: 1.05 };
const ring = (y: number): Vec3[] => circle([0, y, 0], [0, 1, 0], TANK.r);

export const ghosts: SceneDef = {
  id: 'ghost-particles', q: null, title: 'Ghosts from the Sun', question: 'What is passing through you right now?',
  answer: [
    'Neutrinos. They are made in the middle of the Sun, and 65 billion of them go through every square centimetre of you each second. You feel nothing, because they hardly ever touch anything.',
    'They don’t stop for the Earth either. At night they come up through the floor.',
    'That makes them useful. Light takes many thousands of years to struggle out from the middle of the Sun. Neutrinos fly straight out and are here in about eight minutes. They are the only way to see what the Sun’s heart is doing today.',
  ],
  perView: true,
  setup(app) {
    view = 'through'; night = false; running = true; secs = 0; hits = 0; glow = 0;
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines, tank = (f: () => Vec3[]) => () => (view === 'catch' ? f().map(onStage) : []);
    [-1, -0.5, 0, 0.5, 1].forEach((y, i) => L.set(`gh-t${i}`, { space: 'world', color: '#7fb4ff', width: i % 4 === 0 ? 2 : 1, alpha: i % 4 === 0 ? 0.9 : 0.35, pts: tank(() => ring(y * TANK.h)) }));
    for (let i = 0; i < 12; i++) L.set(`gh-u${i}`, { space: 'world', color: '#7fb4ff', width: 1, alpha: 0.35, pts: tank(() => { const a = (i * Math.PI) / 6, x = TANK.r * Math.cos(a), z = TANK.r * Math.sin(a); return [[x, -TANK.h, z], [x, TANK.h, z]]; }) });
    // The cone of blue light from a hit, falling as a ring on the wall.
    L.set('gh-flash', { space: 'world', color: '#aee6ff', width: 4, alpha: 1, pts: tank(() => (glow <= 0 ? [] : Array.from({ length: 41 }, (_, i) => { const a = (2 * Math.PI * i) / 40, r = 0.42; const y = where[1] + r * Math.sin(a), b = (r * Math.cos(a)) / TANK.r; return [TANK.r * Math.cos(b), Math.max(-TANK.h, Math.min(TANK.h, y)), TANK.r * Math.sin(b)] as Vec3; }))) });
    [0, 1, 2, 3].forEach((i) => L.set(`gh-c${i}`, { space: 'world', color: '#aee6ff', width: 1.4, alpha: 0.7, pts: tank(() => { if (glow <= 0) return []; const a = (i * Math.PI) / 2 + 0.5, b = (0.42 * Math.cos(a)) / TANK.r; return [where, [TANK.r * Math.cos(b), where[1] + 0.42 * Math.sin(a), TANK.r * Math.sin(b)]]; }) }));
  },
  views: [
    { id: 'through', label: 'Through the Earth', go: (a: App, i: boolean) => { view = 'through'; secs = 0; a.engine.motes.sets = [set]; a.engine.marks.marks = []; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Earth', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.1, fov: 45 }, i); } },
    { id: 'catch', label: 'How to catch one', go: (a: App, i: boolean) => { view = 'catch'; secs = 0; hits = 0; glow = 0; a.engine.motes.sets = [set]; a.engine.stage.balls = []; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The tank', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 7.4, yaw: -1.9, pitch: 0.28, fov: 45 }, i); } },
  ],
  controls: () => (view === 'through' ? [
    { type: 'choice', id: 'side', label: 'You are on the', options: [{ value: 'day', label: 'Day side' }, { value: 'night', label: 'Night side' }], get: () => (night ? 'night' : 'day'), set: (v) => { night = v === 'night'; } },
    { type: 'readout', id: 'count', label: 'Through your thumbnail so far', value: () => `${n(through(HAND, secs))}. ${night ? 'Just as many as by day: the whole Earth was in the way, and made no difference' : 'Coming down through the sky'}` },
    { type: 'readout', id: 'earth', label: 'Stopped by the whole Earth', value: () => `About 1 in ${n(1 / stopped(12742), 1)}` },
    { type: 'readout', id: 'lead', label: 'What would stop them?', value: () => 'To catch half of them you would need a wall of lead about a light-year thick' },
    { type: 'readout', id: 'trip', label: 'From the middle of the Sun', value: () => `${(TRIP / 60).toFixed(1)} minutes. Light made in the same place takes many thousands of years to work its way out` },
    { type: 'toggle', id: 'run', label: 'Let them fly', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The count is the real one, ${n(FLOW)} a second through each square centimetre. Each dot stands for an unimaginable number. They really go through the Earth in a twenty-fifth of a second, and can’t be seen` },
  ] : [
    { type: 'readout', id: 'how', label: 'How it works', value: () => 'Fill a tank with 50,000 tonnes of very pure water, a kilometre under a mountain in Japan. Line it with 11,000 electric eyes, and wait in the dark. Once in a very long while a neutrino hits something, and there is a faint ring of blue light on the wall' },
    { type: 'readout', id: 'hits', label: 'Caught so far', value: () => `${hits}` },
    { type: 'toggle', id: 'run', label: 'Keep watching', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'star', label: 'The day a star exploded', value: () => 'On 23 February 1987 three detectors caught about 25 of them within 13 seconds. Two or three hours later the light of an exploding star arrived, from a small galaxy next door. The ghosts had got out first' },
    { type: 'readout', id: 'ice', label: 'The biggest one', value: () => 'IceCube, at the South Pole, uses a cubic kilometre of ice as its tank. It looks for rarer, stronger ones from far beyond our galaxy' },
    { type: 'readout', id: 'why', label: 'A mystery they solved', value: () => 'For thirty years only a third to a half of the expected ones turned up. It turned out that they change from one kind into another on the way here, and the early detectors knew only one kind' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The tank has the right shape. Real flashes are far too faint and quick to see, and only about twenty or so a day are from the Sun. Here they come every few seconds' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = running && !app.engine.travelling;
    if (go) secs += dt;
    const fast = view === 'through' ? 0.45 : 0.6, wide = view === 'through' ? 1.35 : 1.1;
    lanes.forEach(([a, y, z], i) => { const u = (a + secs * fast) % 1; set.at.set([-2.6 + 5.2 * u, y * wide, z * wide], 3 * i); });
    if (view === 'through') { app.engine.stage.balls = [{ id: 'earth', pos: [0, 0, 0], r: 1, spin: { pole: [0, 1, 0], prime: [0.3, 0, 0.95] }, sun: [-60, 0, 20], ambient: 0.1 }]; app.engine.marks.marks = [{ pos: onStage([night ? 1.02 : -1.02, 0, 0.1]), color: '#f0c15a', px: 22 }]; return; }
    if (go) { glow -= dt; if (glow < -2.6) { glow = 1.3; hits++; where = [-0.1, (d() - 0.5) * 1.1, 0]; } }
    const m: Mark[] = glow > 0 ? [{ pos: onStage(where), color: '#dff6ff', px: 40, alpha: Math.min(1, glow) }] : []; app.engine.marks.marks = m;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 16): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'through') return [tag('gh-y', 'You', [night ? 1.02 : -1.02, 0, 0.1]), tag('gh-s', 'From the Sun', [-1.7, 1.45, 0], 0)];
    return [tag('gh-w', '40 metres of pure water', [0, -TANK.h, 0], 26), ...(glow > 0 ? [tag('gh-g', 'Got one', where, -28)] : [])];
  },
};
