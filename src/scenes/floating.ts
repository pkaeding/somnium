import { AWAY, HIGH, HUMP, load, plane, pull, PULL_UP, R, radius, ROUND, shot, START } from '../core/cannon';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

let view = 'cannon';
let v = 6.8;
/** How far round the shot has gone, and seconds since. */
let turn = 0;
let secs = 0;
let clock = 0;
let running = true;
let last = 0;
const n = (x: number, d = 2) => Number(x.toPrecision(d)).toLocaleString('en-US');
const SIZE = 1.35, K = SIZE / R;
const place = (r: number, a: number): Vec3 => [r * K * Math.sin(a), r * K * Math.cos(a), 0];
const again = () => { turn = 0; secs = 0; running = true; };
/** Shown on screen: the path up to where it lands, or right round. */
function path(): Vec3[] { const s = shot(v), end = s.fate === 'lands' ? s.reach / R : s.fate === 'round' ? 2 * Math.PI : 2.6, pts: Vec3[] = []; for (let i = 0; i <= 200; i++) { const r = radius(v, (end * i) / 200); if (r > 60000) break; pts.push(place(r, (end * i) / 200)); } return pts; }
const done = () => shot(v).fate === 'lands' && turn >= shot(v).reach / R;
const W = 3.4 / plane(HUMP * 2)[0], hump = (t: number): Vec3 => { const [x, y] = plane(t); return [-1.7 + x * W, -0.1 + y * W * 2, 0]; };
const phase = () => { const s = clock % HUMP; return s < PULL_UP ? 'up' : load(clock) === 0 ? 'float' : 'out'; };
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, X = (t: number) => 40 + (t / (2 * HUMP)) * (w - 52), Y = (x: number) => foot - (x / 2) * (foot - 8);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('twice', 0, Y(2) + 8); g.fillText('usual', 0, Y(1) + 3); g.fillText('none', 0, Y(0)); g.textAlign = 'center'; for (const t of [0, 30, 60, 90]) g.fillText(`${t} s`, X(t), h - 5);
  g.strokeStyle = 'rgba(236,230,216,0.25)'; g.beginPath(); g.moveTo(40, Y(1)); g.lineTo(w - 12, Y(1)); g.stroke();
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); for (let t = 0; t <= 2 * HUMP; t += 0.1) (t === 0 ? g.moveTo : g.lineTo).call(g, X(t), Y(load(t))); g.stroke();
}

export const floating: SceneDef = {
  id: 'why-astronauts-float', q: null, title: 'Why astronauts float', question: 'Why do astronauts float?',
  answer: [
    'Because they are falling. So is their ship, at the same rate, so nothing presses them to the floor. There is plenty of gravity up there: at the Space Station it is still almost nine-tenths as strong as on the ground.',
    'Then why don’t they hit the Earth? Isaac Newton imagined a cannon on a very high mountain. Fire it gently and the ball curves down to the ground. Fire it harder and it lands farther off. Hard enough, and the ground curves away as fast as the ball falls. It falls for ever, and never lands.',
    'That is all an orbit is: falling, and missing. Engineers call it free fall.',
  ],
  perView: true,
  setup(app) {
    view = 'cannon'; v = 6.8; clock = 0; again();
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
    const L = app.engine.lines, on = (id: string, f: () => Vec3[]) => () => (view === id ? f().map(onStage) : []);
    L.set('fl-path', { space: 'world', color: '#f0c15a', width: 2.2, alpha: 0.95, pts: on('cannon', path) });
    L.set('fl-round', { space: 'world', color: '#8fd0ff', width: 1.1, alpha: 0.4, dashes: 90, pts: on('cannon', () => circle([0, 0, 0], [0, 0, 1], START * K)) });
    L.set('fl-hump', { space: 'world', color: '#8fd0ff', width: 2, alpha: 0.7, pts: on('plane', () => Array.from({ length: 201 }, (_, i) => hump((i / 100) * HUMP))) });
    [0, 1].forEach((k) => L.set(`fl-float${k}`, { space: 'world', color: '#f0c15a', width: 4, alpha: 1, pts: on('plane', () => Array.from({ length: 41 }, (_, i) => hump(k * HUMP + PULL_UP + (i / 40) * (HUMP - 2 * PULL_UP)))) }));
    L.set('fl-down', { space: 'world', color: '#9be28c', width: 2, alpha: 0.9, pts: on('cannon', () => { const r = radius(v, turn); if (!Number.isFinite(r) || r > 40000 || done()) return []; const k = 1 - 0.35 * pull(r - R); return [place(r, turn), place(r * k, turn)]; }) });
  },
  views: ([['cannon', 'Newton’s cannon'], ['plane', 'Float without a rocket']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; a.engine.stage.balls = []; a.engine.marks.marks = []; if (id === 'cannon') again(); else { running = true; clock = 0; }
    a.chart(id === 'plane' ? { title: 'How heavy you feel, against the usual', alt: `Nearly twice as heavy for ${PULL_UP.toFixed(0)} seconds, then no weight for 22, then nearly twice as heavy again`, height: 110, lift: true, draw: graph } : null);
    a.go({ mode: 'orbit', target: { kind: 'point', name: id === 'cannon' ? 'The Earth' : 'The aeroplane', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'cannon' ? [
    { type: 'slider', id: 'speed', label: 'Fire it at', min: 1, max: 12, step: 0.01, get: () => v, set: (x) => { v = Math.abs(x - ROUND) < 0.03 ? ROUND : x; again(); }, format: (x) => `${x.toFixed(2)} km a second` },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'fire', label: 'Fire again', run: () => { again(); app.refresh(); } }, { id: 'just', label: 'Just fast enough', run: () => { v = ROUND; again(); app.refresh(); } }] },
    { type: 'readout', id: 'fate', label: 'The ball', value: () => { const s = shot(v); return s.fate === 'lands' ? `Comes down ${n(s.reach)} km away` : s.fate === 'away' ? 'Never comes back. This is faster than escape speed' : v === ROUND ? `Goes round in a circle, once every ${s.minutes.toFixed(0)} minutes, as the Space Station does` : `Goes round and round, once every ${s.minutes < 180 ? `${s.minutes.toFixed(0)} minutes` : `${n(s.minutes / 60)} hours`}. ${s.top > HIGH + 20 ? `It swings out to ${n(s.top)} km` : 'It dips low on the far side'}`; } },
    { type: 'toggle', id: 'run', label: 'Let it fly', get: () => running, set: (x) => { running = x; } },
    { type: 'readout', id: 'pull', label: 'Earth’s pull on it (green)', value: () => { const r = radius(v, turn); return Number.isFinite(r) && r < 1e6 ? `${Math.round(pull(r - R) * 100)}% of the pull at the ground` : 'Almost none left'; } },
    { type: 'readout', id: 'two', label: 'Two speeds to know', value: () => `From ${HIGH} km up: ${ROUND.toFixed(1)} km a second to stay up, ${AWAY.toFixed(1)} to leave for good` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The ball follows the real law, with no air in the way. The mountain is ${HIGH} km high, as high as the Space Station and 45 times Mount Everest. It is to scale, but time runs fast` },
  ] : [
    { type: 'readout', id: 'now', label: 'On board, now', value: () => (phase() === 'float' ? 'Everyone floats. The aeroplane is following the path of a thrown ball' : 'Everyone is pressed to the floor, nearly twice as heavy as usual') },
    { type: 'toggle', id: 'run', label: 'Fly', get: () => running, set: (x) => { running = x; } },
    { type: 'readout', id: 'up', label: 'Odd, but true', value: () => 'You float on the way up as well as on the way down. It starts the moment the plane stops pushing you, even while you are still climbing' },
    { type: 'readout', id: 'real', label: 'Who does this?', value: () => 'Astronauts in training, scientists, and film crews. A European plane flies about 30 humps in one trip. People often feel sick' },
    { type: 'readout', id: 'home', label: 'Try it at home', value: () => 'Jump. You are weightless until your feet touch the ground. Or make a hole near the bottom of a paper cup of water and drop it: while it falls, the water stops coming out' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The times and shape follow the real laws for 22 seconds of floating. The humps are drawn twice as tall as they are, and a real plane flies level for a while between them' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = running && !app.engine.travelling;
    if (view === 'cannon') {
      if (go && !done()) for (let i = 0; i < 20; i++) { const r = radius(v, turn); if (!Number.isFinite(r) || r > 60000) { again(); break; } const h = v * START, s = (dt * 420) / 20; turn += (h / (r * r)) * s; secs += s; if (done()) { turn = shot(v).reach / R; break; } }
      app.engine.stage.balls = [{ id: 'earth', pos: [0, 0, 0], r: SIZE, spin: { pole: [0, 1, 0], prime: [0.8, 0, -0.6] }, sun: [30, 20, 60], ambient: 0.08 }];
      const r = radius(v, turn); app.engine.marks.marks = [{ pos: onStage(place(START, 0)), color: '#ffffff', px: 16, ring: true }, ...(Number.isFinite(r) ? [{ pos: onStage(place(r, turn)), color: '#f0c15a', px: 26 }] : [])]; return;
    }
    if (go) clock = (clock + dt * 6) % (2 * HUMP);
    app.engine.marks.marks = [{ pos: onStage(hump(clock)), color: phase() === 'float' ? '#f0c15a' : '#ffffff', px: 34 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = -18): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'cannon') return [tag('fl-c', 'The cannon', place(START, 0), -20), ...(done() ? [tag('fl-l', 'Lands here', place(R * 1.2, turn), 0)] : [])];
    return [tag('fl-p', phase() === 'float' ? 'No weight' : 'Heavy', hump(clock), -24), tag('fl-f', 'Floating', hump(HUMP / 2), 26)];
  },
};
