import { edge, escape, LIGHT, pull, slow, spoon, THINGS } from '../core/squeeze';
import { kelvinToRgb } from '../core/stars';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const BIG = 0.95;
/** The rings lie in front of the ball, so they are drawn smaller to look right beside it. */
const NEARER = 7 / 8;
/** Things to compare with: half-width, km. */
const RULERS = [{ name: 'The Earth', r: 6371, color: '#8fb8ff' }, { name: 'The Moon', r: 1737, color: '#d8d4cc' }, { name: 'A big city', r: 15, color: '#8ff0b0' }, { name: 'A football', r: 0.00011, color: '#8ff0b0' }, { name: 'A cherry', r: 0.0000105, color: '#ff8a8a' }] as const;
let thing: (typeof THINGS)[number] = THINGS[0];
/** 0 as it is, 1 at the point of no return. */
let k = 0;
let last = 0;
let squeezing = false;
let time = 0;
const km = () => thing.km * (edge(thing.suns) / thing.km) ** k, gone = () => k >= 0.9995;
const n = (v: number, d = 2): string => { for (const [m, s] of [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']] as const) if (v >= m) return `${Number((v / m).toPrecision(d)).toLocaleString('en-US')}${s}`; return Number(v.toPrecision(d)).toLocaleString('en-US'); };
const long = (v: number) => (v >= 1 ? `${n(v, 3)} km` : v >= 0.001 ? `${n(v * 1000, 3)} metres` : v >= 1e-5 ? `${n(v * 1e5)} cm` : `${n(v * 1e6)} mm`);
/** The ball shrinks a little on screen; the rulers beside it show by how much it really has. */
const size = () => BIG * (1 - 0.45 * k);

export const squeeze: SceneDef = {
  id: 'squeeze-the-sun', q: null, title: 'Squeeze the Sun', question: 'Could the Sun turn into a black hole?',
  answer: [
    'No. It isn’t heavy enough. But anything would become a black hole if you could squeeze it small enough. For the Sun that is a ball six kilometres across. For the whole Earth, a cherry.',
    'The smaller it gets with the same weight in it, the harder it pulls at its surface, and the faster you must go to leave. When even light is too slow, that’s it: nothing comes out again. The size where that happens is the Schwarzschild radius.',
    'Nature does squeeze stars, and stops at two stages on the way. The Sun will stop at the first of them, a white dwarf the size of the Earth. The second is a neutron star, no wider than a city.',
  ],
  setup(app) {
    thing = THINGS[0]; k = 0; squeezing = false; time = 0;
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    RULERS.forEach((r, i) => L.set(`sq-r${i}`, { space: 'world', color: r.color, width: 2, alpha: 0.9, pts: () => { const s = (r.r / km()) * size(); return s > 0.012 && s < 1.55 ? circle([0, 0, 0], [0, 0, 1], s * NEARER).map((p) => onStage([p[0], p[1], 1])) : []; } }));
    for (let i = 0; i < 3; i++) L.set(`sq-h${i}`, { space: 'world', color: i ? '#ff9a5a' : '#ffffff', width: 3 - i * 0.7, alpha: 0.9 - i * 0.3, pts: () => (gone() ? circle([0, 0, 0], [0, 0, 1], size() * (1 + 0.05 * i + 0.012 * Math.sin(time * 2 + i))).map(onStage) : []) });
  },
  views: [{ id: 'squeeze', label: 'Squeeze it', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'The ball', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'choice', id: 'thing', label: 'Take', options: THINGS.map(({ value, label }) => ({ value, label })), get: () => thing.value, set: (v) => { thing = THINGS.find((t) => t.value === v)!; k = 0; squeezing = false; app.refresh(); } },
    { type: 'slider', id: 'k', label: 'Squeeze it to', min: 0, max: 1, step: 0.002, get: () => k, set: (v) => { k = v; squeezing = false; }, format: () => `${long(km() * 2)} across` },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'all', label: 'Squeeze it all the way', run: () => { squeezing = true; if (gone()) k = 0; app.refresh(); } }] },
    { type: 'readout', id: 'is', label: 'Now it is', value: () => { const r = km(); if (gone()) return 'A black hole. Its weight is all still there, and far away you would feel no change at all'; if (k === 0) return 'Just as it is'; if (thing.value === 'earth') return 'Something nature never makes. It would burst back the moment you let go'; return r < 9 ? 'Too small to hold itself up. Nothing known can stop it now' : r < 16 ? 'A neutron star, the last stop. Real ones are the crushed hearts of exploded stars, and weigh rather more than the Sun' : r > 4500 && r < 9000 ? 'A white dwarf. In some eight billion years this is what will be left of the Sun' : r < 4500 ? 'Between two stops. A star this size would fall in at once' : 'Hotter and hotter as it is squeezed'; } },
    { type: 'readout', id: 'spoon', label: 'A teaspoon of it weighs', value: () => { const t = spoon(thing.suns, km()); return gone() ? 'There is no longer any “it” to spoon' : t < 0.001 ? `${n(t * 1e6)} grams` : t < 1 ? `${n(t * 1000)} kg` : `${n(t)} tonnes${t > 5.5e9 ? `, or ${n(t / 6e6)} Great Pyramids` : ''}`; } },
    { type: 'readout', id: 'leave', label: 'To leave it you must go', value: () => { const v = escape(thing.suns, km()); return gone() ? 'Faster than light, which nothing can' : `${n(v)} km a second${v > 3000 ? `, or ${n((100 * v) / LIGHT)}% of the speed of light` : ''}`; } },
    { type: 'readout', id: 'pull', label: 'You would weigh', value: () => (gone() ? 'There is nothing to stand on' : `${n(pull(thing.suns, km()))} times as much as here`) },
    { type: 'readout', id: 'slow', label: 'Time on its surface', value: () => { const s = slow(thing.suns, km()); return gone() ? 'Stops, as seen from far away' : s > 0.9999 ? 'Runs as here, or as good as' : `Runs at ${n(s * 100, 3)}% of our pace`; } },
    { type: 'readout', id: 'real', label: 'How do real ones form?', value: () => 'When a star that began with more than about 20 times the Sun’s weight runs out of fuel, its heart falls in on itself, and nothing can hold it up' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sums are right as long as the ball doesn’t spin, though weight near the end is by Newton’s rule and really climbs even faster. On screen the ball hardly shrinks: watch the rings of known size grow instead. Its colours are only a hint' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (app.engine.travelling) return; time += dt;
    if (squeezing) { k = Math.min(1, k + dt / 14); if (k >= 1) squeezing = false; }
    const spin = { pole: [0, 1, 0] as Vec3, prime: [Math.cos(time * 0.2), 0, -Math.sin(time * 0.2)] as Vec3 };
    app.engine.stage.balls = gone() ? [] : thing.value === 'earth' && k < 0.02 ? [{ id: 'earth', pos: [0, 0, 0], r: size(), spin, sun: [30, 20, 60], ambient: 0.1 }] : [{ id: 'sun', pos: [0, 0, 0], r: size(), spin, sun: [9, 9, 9], tint: kelvinToRgb(thing.value === 'earth' ? 1800 + 9000 * k : 5800 + 16000 * k) as [number, number, number] }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    const out = RULERS.flatMap((r, i) => { const s = (r.r / km()) * size(); return s > 0.012 && s < 1.55 ? [tag(`sq-l${i}`, r.name, [0, -s * NEARER, 1], 14)] : []; });
    if (gone()) out.push(tag('sq-b', 'No way out', [0, 0, 0])); return out;
  },
};
