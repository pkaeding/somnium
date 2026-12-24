import { age, BOX_MPC, COUNT, emptyShare, N, SHOTS, START, web, type Web } from '../core/web';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const SIZE = 2.5, K = SIZE / N;
/** The slice is this many cells deep. */
const DEEP = 5;
let made: Web | null = null;
/** Small fixed nudges, in cells, so the even rows of the start don’t show. They fade where matter is crowded. */
const nudge = (() => { const r = rng(5); return Float32Array.from({ length: COUNT * 3 }, () => r() - 0.5); })();
let s = 0;
let running = true;
let slice = false;
let last = 0;
let empty = 0;
let hole: Vec3 = [0, 0, 0];
const thin = new Float32Array(COUNT * 3), mid = new Float32Array(COUNT * 3), thick = new Float32Array(COUNT * 3);
let counts = [0, 0, 0];
const where = (c: number): Vec3 => [c % N, (c >> 5) % N, c >> 10];
const spot = (c: Vec3): Vec3 => [(c[0] - N / 2) * K, (c[1] - N / 2) * K, (c[2] - N / 2) * K];
const when = () => age(START + (s / (SHOTS - 1)) * (1 - START));
/** The middle of the emptiest place inside the slice, today. */
function emptiest(w: Web): Vec3 { const d = w.crowds.at(-1)!, z0 = where(w.knot)[2]; let best = 1e9, at: Vec3 = [0, 0, 0]; for (let y = 5; y < N - 5; y++) for (let x = 5; x < N - 5; x++) { let n = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) for (let k = -2; k <= 2; k++) n += d[(((z0 + k + N) % N) * N + y + j) * N + x + i]!; if (n < best) { best = n; at = [x, y, z0]; } } return at; }

export const cosmicWeb: SceneDef = {
  id: 'the-cosmic-web', q: null, title: 'The cosmic web', question: 'Are galaxies scattered evenly through space?',
  answer: [
    'No. They lie along threads, like dew on a spider’s web. Where threads meet there are great crowds of galaxies. In between are huge voids, with hardly anything in them. It’s called the cosmic web.',
    'Gravity spun it. At the start, matter was spread almost perfectly evenly. But some places had a tiny bit more than others, and so pulled a little harder. They drew matter in from round about, and then pulled harder still. The rich got richer.',
    'Most of what moves here is dark matter, which we can’t see. Ordinary gas fell in after it, and lit up as galaxies. So the lights of the galaxies show us where the hidden web is.',
  ],
  setup(app) { if (!made) { made = web(); hole = emptiest(made); } s = 0; running = true; slice = false; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); },
  views: [{ id: 'grow', label: 'Watch it grow', go: (a: App, i: boolean) => { slice = false; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2 + 0.5, pitch: 0.32, fov: 45 }, i); } }, { id: 'slice', label: 'A thin slice', go: (a: App, i: boolean) => { slice = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.0, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } }],
  controls: () => [
    { type: 'slider', id: 's', label: 'Since the beginning', min: 0, max: SHOTS - 1, step: 0.1, get: () => s, set: (v) => { s = v; running = false; }, format: () => `${when().toFixed(1)} billion years` },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (v) => { running = v; if (v && s >= SHOTS - 1) s = 0; } },
    { type: 'readout', id: 'empty', label: 'Nearly empty', value: () => `${Math.round(empty * 100)}% of this box holds less than half the average` },
    { type: 'readout', id: 'size', label: 'How big is this box?', value: () => `Now, about ${Math.round((BOX_MPC * 3.2616) / 10) * 10} million light-years along each side. Our whole galaxy would be far smaller than one dot` },
    { type: 'readout', id: 'found', label: 'Has anyone seen it?', value: () => 'Yes. When people first mapped galaxies in depth, in the 1970s and 1980s, they found gaps 30 to 300 million light-years wide, and long walls between them. Later maps of millions of galaxies show the same web' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Each of the ${COUNT.toLocaleString('en-US')} dots really moves under the pull of all the rest, from ripples like those seen in the oldest light. It’s a made-up piece of space, not a map of ours. The box should be growing as space expands. We keep it the same size, so you can see the web. Each dot stands for more matter than several galaxies, so single galaxies are lost. Dots in thin places are nudged a little, to hide the neat rows they start in` },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { s = Math.min(SHOTS - 1, s + dt * 3.6); if (s >= SHOTS - 1) running = false; }
    const w = made!, i = Math.min(SHOTS - 2, Math.floor(s)), q = s - i, a = w.shots[i]!, b = w.shots[i + 1]!, d = w.crowds[q < 0.5 ? i : i + 1]!, z0 = where(w.knot)[2], out = [thin, mid, thick]; counts = [0, 0, 0]; empty = emptyShare(d);
    for (let j = 0; j < COUNT * 3; j += 3) {
      const at = (o: number) => { let g = b[j + o]! - a[j + o]!; if (g > N / 2) g -= N; else if (g < -N / 2) g += N; const v = a[j + o]! + g * q; return v < 0 ? v + N : v >= N ? v - N : v; }, x = at(0), y = at(1), z = at(2);
      if (slice && Math.abs(z - z0) > DEEP / 2) continue;
      const m = N - 1, c = d[((Math.round(z) & m) * N + (Math.round(y) & m)) * N + (Math.round(x) & m)]!, k = c > 12 ? 2 : c > 3 ? 1 : 0, o = counts[k]!++ * 3, t = out[k]!, e = Math.min(1, 1 / c); t[o] = (x + nudge[j]! * e - N / 2) * K; t[o + 1] = (y + nudge[j + 1]! * e - N / 2) * K; t[o + 2] = slice ? 0 : (z + nudge[j + 2]! * e - N / 2) * K;
    }
    app.engine.motes.sets = [{ at: thin, color: '#5f86ff', px: slice ? 5 : 3.2, alpha: slice ? 0.5 : 0.24, count: counts[0]! }, { at: mid, color: '#b48cff', px: slice ? 5 : 3.6, alpha: slice ? 0.6 : 0.3, count: counts[1]! }, { at: thick, color: '#ffd9a0', px: slice ? 5 : 4, alpha: slice ? 0.6 : 0.4, count: counts[2]! }];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling || s < (SHOTS - 1) * 0.6) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); const k = spot(where(made!.knot)), h = spot(hole); return [tag('we-k', 'A crowd of galaxies', slice ? [k[0], k[1], 0] : k, 18), ...(slice ? [tag('we-v', 'A void', [h[0], h[1], 0])] : [])]; },
};
