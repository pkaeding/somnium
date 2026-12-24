import { FIRST, grow, kind, LAST, mass, OURS, worldsAt, type History, type World } from '../core/accrete';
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

const COLORS = { speck: '#b9b0a4', rock: '#ff9a6b', ice: '#8fd0ff', gas: '#f0c79a' } as const;
const NAMES = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
let view = 'grow';
let seed = 4;
let dust = 1;
/** Powers of ten of years. */
let at = 3.9;
let running = true;
let last = 0;
let clock = 0;
let story: History = grow(4);
let list: World[] = [];
let sown: { a: Float32Array; turn: Float32Array; lift: Float32Array; warm: Motes; cold: Motes } | null = null;
const END = Math.log10(LAST);
const wide = (a: number) => 0.36 * Math.sqrt(a);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const years = (t: number) => (t >= 1e6 ? `${n(t / 1e6)} million years` : `${n(t)} years`);
const place = (a: number, angle: number): Vec3 => { const r = wide(a), t = angle + clock * 0.9 * a ** -0.75; return [r * Math.cos(t), 0, -r * Math.sin(t)]; };
const again = () => { story = grow(seed, dust); at = 3.9; running = true; list = worldsAt(story, 1); };
function sow(): NonNullable<typeof sown> {
  const N = 9000, d = rng(3), a = new Float32Array(N), turn = new Float32Array(N), lift = new Float32Array(N);
  for (let i = 0; i < N; i++) { const r = 0.18 + 2.05 * Math.sqrt(d()); a[i] = (r / 0.36) ** 2; turn[i] = 2 * Math.PI * d(); lift[i] = (d() - d()) * 0.09 * r; }
  return { a, turn, lift, warm: { at: new Float32Array(N * 3), color: '#ffb27a', px: 9, alpha: 0.2 }, cold: { at: new Float32Array(N * 3), color: '#9fb6d8', px: 9, alpha: 0.16 } };
}
const biggest = () => [...list].sort((p, q) => mass(q) - mass(p))[0]!;
const say = () => { const c = { rock: 0, ice: 0, gas: 0, speck: 0 }; for (const w of list) c[kind(w)]++; return `${c.rock} rocky, ${c.gas} gas giant${c.gas === 1 ? '' : 's'}, ${c.ice} of ice and rock${c.speck ? `, and ${c.speck} small ones` : ''}`; };

export const planetBirth: SceneDef = {
  id: 'where-planets-came-from', q: null, title: 'Where planets came from', question: 'Where did the planets come from?',
  answer: [
    'From leftovers. When the Sun formed, 4.6 billion years ago, a flat disc of gas and dust was left turning round it, called a protoplanetary disc. The dust stuck together into grains, then rocks, then worlds.',
    'Then came the great pile-up. Dozens of small worlds crossed paths and crashed, until only a few were left, far enough apart to leave each other alone. One of the last crashes probably made our Moon.',
    'Far from the Sun it was cold enough for ice, so worlds grew bigger there. The biggest pulled in gas as well, and became giants. They had to hurry: within a few million years the gas was gone.',
    'Roll the dice, and grow another set of planets. No two come out alike.',
  ],
  perView: true,
  setup(app) {
    view = 'grow'; seed = 4; dust = 1; clock = 0; again(); sown = sow();
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
    app.engine.lines.set('ac-ice', { space: 'world', color: '#8fd0ff', width: 1.3, alpha: 0.5, dashes: 90, pts: () => circle([0, 0, 0], [0, 1, 0], wide(2.7)).map(onStage) });
    for (let i = 0; i < 14; i++) app.engine.lines.set(`ac-${i}`, { space: 'world', color: '#ece6d8', width: 1.1, alpha: 0.28, pts: () => { const w = view === 'ours' || at > 7.3 ? list[i] : undefined; return w ? circle([0, 0, 0], [0, 1, 0], wide(w.a)).map(onStage) : []; } });
  },
  views: ([['grow', 'Grow some planets'], ['ours', 'How ours turned out']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; list = id === 'ours' ? [...OURS] : worldsAt(story, 10 ** at); a.engine.motes.sets = id === 'grow' ? [sown!.warm, sown!.cold] : [];
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.8, yaw: -Math.PI / 2, pitch: 0.85, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'grow' ? [
    { type: 'slider', id: 'age', label: 'Since the disc formed', min: 3.9, max: Number(END.toFixed(2)), step: 0.01, get: () => at, set: (v) => { at = v; running = false; }, format: (v) => years(10 ** v) },
    { type: 'toggle', id: 'run', label: 'Let it grow', get: () => running, set: (v) => { running = v; if (v && at >= END - 0.02) at = 3.9; } },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'roll', label: 'Roll again', run: () => { seed++; again(); app.refresh(); } }, { id: 'end', label: 'Skip to the end', run: () => { at = END; running = false; } }] },
    { type: 'slider', id: 'dust', label: 'Dust to build with', min: 0.3, max: 2, step: 0.1, get: () => dust, set: (v) => { dust = v; again(); }, format: (v) => (Math.abs(v - 1) < 0.05 ? 'As we had' : `${v.toFixed(1)} times ours`) },
    { type: 'readout', id: 'now', label: 'What is happening', value: () => (10 ** at < FIRST ? 'Dust has already gathered into about a hundred small worlds' : 10 ** at < story.clear ? `Worlds crash and merge. The disc still has its gas${list.some((w) => kind(w) === 'gas') ? ', and a giant is feeding on it' : ''}` : at < END - 0.05 ? 'The gas has blown away. No more giants can form. Close to the star, the crashes go on' : 'The survivors are too far apart to disturb each other. It is over') },
    { type: 'readout', id: 'count', label: 'Worlds left', value: () => `${list.length}: ${say()}` },
    { type: 'readout', id: 'big', label: 'The biggest', value: () => { const w = biggest(); return `${n(mass(w))} times as heavy as the Earth, ${n(w.a)} times as far out. Jupiter is 318 times, and 5.2 out`; } },
    { type: 'readout', id: 'seen', label: 'Can we see it happen?', value: () => 'Yes. In 2014 the ALMA telescopes in Chile photographed the disc round a very young star, HL Tauri, and found bright rings with dark gaps between them. In 2018 a planet still growing was photographed round another star, PDS 70' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'A toy. The crashes follow simple rules: the most crowded pair goes first, and wide gaps are safe. It gives sensible planets, but leaves out a lot, such as planets that drift inward. Distances are squeezed to fit, and the planets are drawn far too big. The dashed ring is where ice could first form' },
  ] : [
    { type: 'readout', id: 'ours', label: 'Our eight', value: () => 'Four small rocky worlds inside the ice line, then two gas giants, then two of ice, rock and gas. Jupiter is heavier than all the others together' },
    { type: 'readout', id: 'belt', label: 'Why is there a gap after Mars?', value: () => 'Jupiter’s pull stirred up the worlds there before they could join. What is left is the asteroid belt: less stuff than our Moon' },
    { type: 'readout', id: 'usual', label: 'Is that usual?', value: () => 'Not very. Many stars have a planet between Earth and Neptune in size, close in. We have none. And some have giants so close that a year lasts days. Those must have drifted inward after they formed' },
    { type: 'readout', id: 'proof', label: 'What tells the story here', value: () => 'All eight go round the same way and in nearly the same plane, as the disc did. The oldest bits of meteorite are 4,568 million years old. And the craters on the Moon are scars from the last of it' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Drawn just like the planets you grow, so that you can compare them. Distances are squeezed to fit, and the planets are far too big' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; clock += dt;
    if (view === 'grow' && running && !app.engine.travelling) { at = Math.min(END, at + dt * 0.2); if (at >= END) running = false; }
    const t = 10 ** at; list = view === 'ours' ? [...OURS] : worldsAt(story, t);
    app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#fff2c0', px: 60 }, ...list.map((w): Mark => ({ pos: onStage(place(w.a, w.angle)), color: COLORS[kind(w)], px: Math.min(64, 8 + 9 * mass(w) ** 0.33) }))];
    if (view !== 'grow') return;
    // Dust thins as it is swept up, and planets clear a lane along their paths.
    const left = Math.max(0, 1 - Math.max(0, at - Math.log10(story.clear) + 0.5) / 0.6) * Math.min(1, 0.45 + 0.55 * dust), lanes = list.filter((w) => mass(w) > 3).map((w) => [w.a, w.a * Math.min(0.25, 2.2 * (mass(w) / 998838) ** (1 / 3))] as const), s = sown!; let a = 0, b = 0;
    if (left > 0) for (let i = 0; i < s.a.length; i++) { const q = s.a[i]!; if (lanes.some(([c, w]) => Math.abs(q - c) < w)) continue; const o = place(q, s.turn[i]!), p: Vec3 = [o[0], s.lift[i]!, o[2]]; if (q < 2.7) s.warm.at.set(p, 3 * a++); else s.cold.at.set(p, 3 * b++); }
    s.warm.count = a; s.cold.count = b; s.warm.alpha = 0.22 * left; s.cold.alpha = 0.18 * left;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at_: Vec3, offset = 18, priority = 110): Label => ({ key, text, dir: sub(onStage(at_), f.eye), kind: 'place', priority, offset });
    if (view === 'ours') return list.map((w, i) => tag(`ac-o${i}`, NAMES[i]!, place(w.a, w.angle), 18, 110 - i));
    const w = biggest(); return at > 5.3 && w ? [tag('ac-b', `${n(mass(w))} Earths`, place(w.a, w.angle), 22)] : [];
  },
};
