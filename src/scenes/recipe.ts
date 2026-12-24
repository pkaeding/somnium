import { rng } from '../core/galaxy';
import { ageAt, shares, TURN, type Part } from '../core/recipe';
import { kmToAu } from '../core/units';
import type { Vec3 } from '../core/vec';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 3000, FIRST = Math.log10(1 / 1090), ORDER: Part[] = ['atoms', 'dark', 'light', 'push'];
const LOOK: Record<Part, { color: string; name: string; px: number }> = { atoms: { color: '#ffcf6a', name: 'Atoms', px: 11 }, dark: { color: '#b45cff', name: 'Dark matter', px: 11 }, light: { color: '#ffffff', name: 'Light and ghost particles', px: 8 }, push: { color: '#2f9f6a', name: 'Dark energy', px: 11 } };
let log = 0;
let running = false;
let last = 0;
let drawn = NaN;
let seed = new Float32Array(0);
let sets: Record<Part, Float32Array>;
const size = () => 10 ** log;
/** The box really grew eleven hundred times. On screen it grows by about three. */
const box = () => 1.35 * (0.34 + 0.66 * (1 - log / FIRST));
const pct = (v: number) => (v < 0.0005 ? 'next to nothing' : v < 0.01 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`);
const age = (a: number): string => { const g = ageAt(a); return g < 0.001 ? `${(Math.round(g * 1e5) * 10).toLocaleString('en-US')},000 years` : g < 1 ? `${Math.round(g * 1000)} million years` : `${g.toFixed(1)} billion years`; };
/** Dots change kind as the shares change; each keeps its place. */
function deal(): void { const s = shares(size()), b = box(); let i = 0, sum = 0; for (const p of ORDER) { sum += s[p]; const end = p === 'push' ? MANY : Math.round(sum * MANY), a = new Float32Array(Math.max(0, end - i) * 3); for (let j = 0; i < end; i++, j++) { a[j * 3] = seed[i * 3]! * b; a[j * 3 + 1] = seed[i * 3 + 1]! * b; a[j * 3 + 2] = seed[i * 3 + 2]! * b; } sets[p] = a; } }

export const recipe: SceneDef = {
  id: 'what-the-universe-is-made-of', q: null, title: 'The recipe of everything', question: 'What is the universe made of?',
  answer: [
    'Mostly of things we don’t understand. Every star, planet, person and cloud of gas adds up to 5% of it. About 27% is dark matter, which pulls but does not shine. The other 68% is dark energy, which seems to be pushing space apart.',
    'Dark energy turned up in 1998. Two teams measured far-off exploding stars to see how much the growth of the universe was slowing down. It was speeding up. Three of the people who led them shared the Nobel Prize in 2011.',
    'The recipe changes. As space grows, matter is spread thinner, but dark energy seems to stay as strong as ever in each cubic metre. So once it hardly counted, and now it rules. Go back and see.',
  ],
  setup(app) {
    log = 0; running = false; drawn = NaN; sets = { atoms: new Float32Array(0), dark: new Float32Array(0), light: new Float32Array(0), push: new Float32Array(0) }; const r = rng(1998); seed = Float32Array.from({ length: MANY * 3 }, () => r() * 2 - 1);
    app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); const L = app.engine.lines;
    const E: [Vec3, Vec3][] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) E.push([[-1, a, b], [1, a, b]], [[a, -1, b], [a, 1, b]], [[a, b, -1], [a, b, 1]]);
    E.forEach(([p, q], i) => L.set(`re-${i}`, { space: 'world', color: '#8fb8ff', width: 1.3, alpha: 0.4, pts: () => { const b = box(); return [p, q].map((v) => onStage([v[0] * b, v[1] * b, v[2] * b])); } }));
  },
  views: [{ id: 'box', label: 'A box of universe', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 9.6, yaw: -Math.PI / 2 + 0.5, pitch: 0.32, fov: 45 }, i) }],
  controls: () => [
    { type: 'slider', id: 'age', label: 'Age of the universe', min: FIRST, max: 0, step: 0.005, get: () => log, set: (v) => { log = v; running = false; }, format: () => age(size()) },
    { type: 'toggle', id: 'run', label: 'Start from the first light', get: () => running, set: (v) => { running = v; if (v && log >= 0) log = FIRST; } },
    { type: 'readout', id: 'atoms', label: 'Gold: atoms, the stuff of stars and us', value: () => pct(shares(size()).atoms) },
    { type: 'readout', id: 'dark', label: 'Violet: dark matter', value: () => pct(shares(size()).dark) },
    { type: 'readout', id: 'light', label: 'White: light and ghost particles', value: () => pct(shares(size()).light) },
    { type: 'readout', id: 'push', label: 'Green: dark energy', value: () => pct(shares(size()).push) },
    { type: 'readout', id: 'now', label: 'Growing', value: () => (size() < TURN ? 'Slowing down. The pull of all the matter is winning' : 'Speeding up. The push has won, for the last six billion years or so') },
    { type: 'readout', id: 'stars', label: 'How much of it shines?', value: () => 'Less than a tenth of the atoms are in stars and the gas in galaxies. The rest is thin, hot gas in between. So all you see in the sky is under half of one per cent of everything' },
    { type: 'readout', id: 'sure', label: 'Are we sure?', value: () => 'The shares fit many different measurements. But nobody knows what the dark parts are. In 2025 a large survey, DESI, found hints that dark energy is slowly weakening. If that holds up, the recipe needs a new line' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The number of dots of each colour follows the real shares, by weight, counting energy as weight. The dots are not bits of anything, and really the dark parts can’t be seen. The box should have grown 1,100 times wider. Here it only triples' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { log = Math.min(0, log + dt * 0.25); if (log >= 0) running = false; }
    if (log !== drawn) { drawn = log; deal(); }
    app.engine.motes.sets = ORDER.filter((p) => sets[p].length).map((p) => ({ at: sets[p], color: LOOK[p].color, px: LOOK[p].px * (0.35 + 0.48 * box()), alpha: 0.2 + 0.48 * box() }));
  },
};
