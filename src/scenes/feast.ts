import { feast, held, SHOTS, SPAN, STARS, type Feast } from '../core/feast';
import { cloud, KINDS } from '../core/kinds';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Stage units for each kpc. */
const K = 0.032;
let made: Feast | null = null;
let t = 0;
let running = true;
let last = 0;
let left = 1;
const at = new Float32Array(STARS * 3);
let disc: [Float32Array, Float32Array];
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');

export const feastScene: SceneDef = {
  id: 'galaxy-that-eats-galaxies', q: null, title: 'The galaxy that eats', question: 'Does our galaxy eat other galaxies?',
  answer: [
    'Yes, and it is eating one now. The Sagittarius dwarf, a small galaxy, has been going round ours for billions of years. On each pass our galaxy’s pull tears some of its stars away. They trail along its path in a stream that wraps right round the sky.',
    'It comes from uneven pull. The near side of the small galaxy is pulled harder than its middle, and the far side less, so it is stretched. The same thing raises tides in our seas. It’s called a tidal stream.',
    'Big galaxies grow like this. About ten billion years ago the young Milky Way swallowed a much larger one, known as Gaia-Enceladus. Its stars are still here, all round us. They give themselves away by plunging in and out while the others go round.',
  ],
  setup(app) { made ??= feast(); t = 0; left = 1; running = true; const d = cloud(KINDS[5], 6000).map((v) => v * 17 * K); disc = [d.slice(0, 9000), d.slice(9000)]; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); },
  views: [{ id: 'eat', label: 'Watch it happen', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 10.5, yaw: -Math.PI / 2, pitch: 0.3, fov: 45 }, i) }],
  controls: () => [
    { type: 'slider', id: 't', label: 'Time gone by', min: 0, max: SPAN, step: 0.02, get: () => t, set: (v) => { t = v; running = false; }, format: () => (t < 0.02 ? 'the start' : `${t.toFixed(1)} billion years`) },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (v) => { running = v; if (v && t >= SPAN) t = 0; } },
    { type: 'readout', id: 'left', label: 'Stars still held together', value: () => `${n(left * 100)} in every 100` },
    { type: 'readout', id: 'found', label: 'Why did nobody notice?', value: () => 'It’s on the far side of the galaxy’s middle, behind crowds of nearer stars. It was found only in 1994, as a patch of stars all moving together' },
    { type: 'readout', id: 'next', label: 'Who is next?', value: () => 'The Large Magellanic Cloud, a hundred times heavier, will probably fall in within a few billion years. And there is Andromeda, though in that case it’s a meeting of equals' },
    { type: 'readout', id: 'use', label: 'What use are the streams?', value: () => 'They show how our galaxy pulls, and so how its dark matter is spread out, even where nothing shines. Well over a hundred streams are known' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Each of the ${STARS.toLocaleString('en-US')} dots really falls under the pull of both galaxies, worked out step by step. The path is like the Sagittarius dwarf’s, not a copy. The way it loses weight is put in by hand. Our own galaxy is held fixed, though in truth it gets shaken too` },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { t = Math.min(SPAN, t + dt * 0.22); if (t >= SPAN) running = false; }
    const s = Math.min(SHOTS - 1.001, (t / SPAN) * (SHOTS - 1)), i = Math.floor(s), q = s - i, a = made!.shots[i]!, b = made!.shots[i + 1]!; for (let j = 0; j < at.length; j++) at[j] = (a[j]! + (b[j]! - a[j]!) * q) * K; left = held(made!, i);
    app.engine.motes.sets = [{ at: disc[0], color: '#ffcf8a', px: 4, alpha: 0.35 }, { at: disc[1], color: '#8fb4ff', px: 4, alpha: 0.4 }, { at, color: '#ff8fa8', px: 5, alpha: 0.55 }];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); const o = Math.min(SHOTS - 1, Math.round((t / SPAN) * (SHOTS - 1))) * 3, m = made!.middle; return [tag('fe-m', 'The Milky Way', [0, -0.12, 0], 24), ...(left > 0.12 ? [tag('fe-s', 'The small galaxy', [m[o]! * K, m[o + 1]! * K, m[o + 2]! * K], 24)] : [])]; },
};
