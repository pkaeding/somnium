import { rng } from '../core/galaxy';
import { cloud, KINDS } from '../core/kinds';
import { HIGH, LOW, LY, nearest, STEPS } from '../core/scales';
import { circle } from '../render/lines';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const R = 1.35;
let log = LOW;
let running = true;
let last = 0;
let time = 0;
/** What fills each ring: dots, in half-widths of it. */
let fill: { step: number; at: Float32Array; color: string; px: number; alpha: number; out: Float32Array }[] = [];
const scale = (i: number) => R * (STEPS[i]!.km / 10 ** log);
const n = (v: number, d = 2): string => { for (const [m, s] of [[1e24, ' million billion billion'], [1e21, ' thousand billion billion'], [1e18, ' billion billion'], [1e15, ' million billion'], [1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']] as const) if (v >= m) return `${Number((v / m).toPrecision(d)).toLocaleString('en-US')}${s}`; return Number(v.toPrecision(d)).toLocaleString('en-US'); };
const wide = (km: number) => (km > 0.05 * LY ? `${n(km / LY)} light-years` : `${n(km)} km`);
const time_ = (km: number): string => { const s = km / 299792.458; return s < 1 ? `${s.toFixed(2)} seconds` : s < 120 ? `${n(s)} seconds` : s < 7200 ? `${n(s / 60)} minutes` : s < 172800 ? `${n(s / 3600)} hours` : s < 6e7 ? `${n(s / 86400)} days` : `${n(s / 3.156e7)} years`; };

export const scales: SceneDef = {
  id: 'how-big-is-the-universe', q: null, title: 'How big is everything?', question: 'How big is the universe?',
  answer: [
    'The part we can see is a ball about 93 billion light-years across, with us in the middle. It’s called the observable universe. How much more there is beyond, nobody knows. It may go on for ever.',
    'We are in the middle only because it is our view, just as a ship at sea is in the middle of its own horizon. Someone in a far galaxy has a ball of their own.',
    'How can it be 93 billion light-years wide, if it is only 13.8 billion years old? Because space has been stretching. The places that sent us the oldest light were close by then, and have since been carried 46 billion light-years away.',
  ],
  setup(app) {
    log = LOW; running = true; time = 0; const r = rng(93), ball = (k: number, shell = 0): Float32Array => { const a = new Float32Array(k * 3); for (let i = 0; i < k; i++) { const z = r() * 2 - 1, t = r() * 6.2832, q = Math.sqrt(1 - z * z), d = shell ? shell + (1 - shell) * r() : Math.cbrt(r()); a.set([d * q * Math.cos(t), d * z, d * q * Math.sin(t)], i * 3); } return a; };
    // The web: dots drawn toward the nearest of a scatter of threads between knots.
    const knots = Array.from({ length: 90 }, () => { const b = ball(1); return [b[0]!, b[1]!, b[2]!] as Vec3; }), web = new Float32Array(9000 * 3), away = (p: Vec3, q: Vec3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), near = knots.map((a) => [...knots].sort((p, q) => away(p, a) - away(q, a)).slice(1, 4));
    for (let i = 0; i < 9000; i++) { const m = Math.floor(r() * 90), a = knots[m]!, b = near[m]![i % 3]!, t = r() ** 1.6, g = () => (r() - 0.5) * 0.05; web.set([a[0] + (b[0] - a[0]) * t + g(), a[1] + (b[1] - a[1]) * t + g(), a[2] + (b[2] - a[2]) * t + g()], i * 3); }
    const spiral = cloud(KINDS[5], 6000).map((v) => v * 0.9), tilt = (a: Float32Array) => { for (let i = 0; i < a.length; i += 3) { const y = a[i + 1]!, z = a[i + 2]!; a[i + 1] = y * 0.6 - z * 0.8; a[i + 2] = y * 0.8 + z * 0.6; } return a; };
    const group = new Float32Array(44 * 3); for (let i = 0; i < 44; i++) { const home = i % 2 ? [0, 0, 0] : [0.42, 0.24, 0], b = ball(1); group.set([home[0]! + b[0]! * (i < 2 ? 0 : 0.4), home[1]! + b[1]! * (i < 2 ? 0 : 0.4), b[2]! * 0.4], i * 3); }
    const set = (step: number, at: Float32Array, color: string, px: number, alpha: number) => ({ step, at, color, px, alpha, out: new Float32Array(at.length) });
    fill = [set(4, ball(2600, 0.55), '#a9d4ff', 3.5, 0.5), set(5, ball(100), '#ffd9a0', 11, 0.9), set(6, tilt(spiral.slice(0, 9000)), '#ffcf8a', 4, 0.4), set(6, tilt(spiral.slice(9000)), '#8fb4ff', 4, 0.5), set(7, group, '#cfe0ff', 13, 0.9), set(8, web.slice(0, 9000).map((v) => v * 0.95), '#d8c4ff', 4, 0.55), set(9, web, '#c4d4ff', 3.4, 0.5)];
    app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 });
    STEPS.forEach((_, i) => app.engine.lines.set(`sc-${i}`, { space: 'world', color: ['#8ff0b0', '#d8d4cc', '#8fb8ff', '#5f8fff', '#a9d4ff', '#ffd9a0', '#ffcf8a', '#cfe0ff', '#d8c4ff', '#ffffff'][i]!, width: 1.8, alpha: 0.75, pts: () => { const s = scale(i); return s > 0.015 && s < 3.2 ? circle([0, 0, 0], [0, 0, 1], s).map(onStage) : []; } }));
  },
  views: [{ id: 'out', label: 'Go outward', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i) }],
  controls: () => [
    { type: 'slider', id: 'log', label: 'Step back', min: LOW, max: HIGH, step: 0.01, get: () => log, set: (v) => { log = v; running = false; }, format: () => `${wide(2 * 10 ** log)} across` },
    { type: 'toggle', id: 'run', label: 'Keep going outward', get: () => running, set: (v) => { running = v; if (v && log >= HIGH) log = LOW; } },
    { type: 'readout', id: 'name', label: 'Nearest in size', value: () => { const s = nearest(log); return `${s.name}, ${wide(2 * s.km)} across`; } },
    { type: 'readout', id: 'note', label: 'About it', value: () => nearest(log).note },
    { type: 'readout', id: 'light', label: 'Light crosses this view in', value: () => time_(2 * 10 ** log) },
    { type: 'readout', id: 'tens', label: 'Tenfold steps from the Earth', value: () => `${(log - LOW).toFixed(1)} of ${(HIGH - LOW).toFixed(1)}. Each one makes the view ten times wider` },
    { type: 'readout', id: 'more', label: 'What lies beyond?', value: () => 'More of the same, as far as anyone can tell. We have found no sign of an edge or a bend. If space does curve back on itself, the whole must be hundreds of times bigger than the part we see' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Each ring is the right size for its place on the scale. The dots inside are only pictures of what is there, scattered by chance. They are not maps. The rings all share one centre here, but the Earth is really well off to one side in the Milky Way, and in Laniakea' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; time += dt; if (running && !app.engine.travelling) { log = Math.min(HIGH, log + dt * 0.55); if (log >= HIGH) running = false; }
    const e = scale(0); app.engine.stage.balls = e > 0.004 ? [{ id: 'earth', pos: [0, 0, 0], r: e, spin: { pole: [0, 1, 0], prime: [Math.cos(time * 0.2), 0, -Math.sin(time * 0.2)] }, sun: [30, 15, 60], ambient: 0.05 }] : [];
    app.engine.motes.sets = fill.flatMap((s) => { const k = scale(s.step), show = Math.min(1, Math.max(0, (k - 0.06) / 0.25)) * Math.min(1, Math.max(0, (7 - k) / 4)); if (show < 0.01) return []; for (let i = 0; i < s.at.length; i++) s.out[i] = s.at[i]! * k; return [{ at: s.out, color: s.color, px: s.px, alpha: s.alpha * show }]; });
    app.engine.marks.marks = log > LOW + 2.4 && log < LOW + 8 ? [{ pos: onStage([0, 0, 0]), color: '#ffe08a', px: 22 }] : [];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return STEPS.flatMap((s, i) => { const k = scale(i); return k > 0.13 && k < 1.65 ? [tag(`sc-${i}`, s.name, [0, -k, 0], 14)] : []; }); },
};
