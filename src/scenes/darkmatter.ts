import { advance, crash, fit, haloMass, lap, measured, SEEN, seenShare, speed, strayed, swarm, visible, type Swarm } from '../core/darkmatter';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

/** Stage units to a kiloparsec: up close, and from far enough to see the halo. */
const K = 0.115;
const LY = 3261.56;
let view = 'spin';
let dark = 0;
let age = 0;
let running = true;
let t = -1;
let last = 0;
let drawn = '';
let stars: Swarm | null = null;
let dots: { old: Motes; young: Motes; halo: Motes } | null = null;
let clash: { gas: Motes[]; dark: Motes[]; galaxies: Motes; seeds: Float32Array } | null = null;
const COUNT = { low: 5000, medium: 11000, high: 18000 } as const;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const motes = (count: number, color: string, px: number, alpha: number): Motes => ({ at: new Float32Array(count * 3), color, px, alpha });
function begin(app: App): void { stars = swarm(COUNT[app.engine.quality], rng(5)); age = 0; let o = 0; for (const v of stars.old) if (v === 1) o++; if (dots?.old.at.length !== o * 3) dots = { old: motes(o, '#ffc98a', 4, 0.5), young: motes(stars.n - o, '#a9c8ff', 4, 0.6), halo: halo() }; place(); }
function halo(): Motes {
  const m = motes(9000, '#a06bff', 16, 0.05), d = rng(9), top = haloMass(75);
  for (let i = 0; i < 9000; i++) { const want = d() * top; let [lo, hi] = [0, 75]; for (let k = 0; k < 24; k++) { const c = (lo + hi) / 2; if (haloMass(c) < want) lo = c; else hi = c; } const z = 2 * d() - 1, a = 2 * Math.PI * d(), r = Math.sqrt(1 - z * z); m.at.set([lo * r * Math.cos(a) * K, lo * z * K, lo * r * Math.sin(a) * K], i * 3); }
  return m;
}
function place(): void { let a = 0, b = 0; const s = stars!; for (let i = 0; i < s.n; i++) { const m = s.old[i] === 1; (m ? dots!.old : dots!.young).at.set([s.x[i]! * K, s.y[i]! * K, s.z[i]! * K], 3 * (m ? a++ : b++)); } }
/** Two round crowds: the big cluster and the small one. */
function clouds(): NonNullable<typeof clash> {
  const d = rng(31), g = () => (d() + d() + d() + d() - 2) * 1.1, seeds = new Float32Array(9000 * 3).map(g);
  return { seeds, gas: [motes(1800, '#ff7aa8', 24, 0.065), motes(900, '#ff7aa8', 24, 0.065)], dark: [motes(1800, '#6f8cff', 24, 0.065), motes(900, '#6f8cff', 24, 0.065)], galaxies: motes(170, '#ffe9c4', 9, 1) };
}
function collide(): void {
  const c = crash(t), q = clash!, fill = (m: Motes, x: number, wide: number, from: number, squash = 1) => { const count = m.at.length / 3; for (let i = 0; i < count; i++) { const j = (from + i) * 3; m.at.set([x + q.seeds[j]! * wide * squash, q.seeds[j + 1]! * wide * (squash < 1 ? 1.15 : 1), q.seeds[j + 2]! * wide], i * 3); } };
  fill(q.gas[0]!, c.gas[0], 0.72, 0, 1 - 0.3 * c.hot); fill(q.gas[1]!, c.gas[1], 0.42, 1800, 1 - 0.35 * c.hot); fill(q.dark[0]!, c.dark[0], 0.8, 2700); fill(q.dark[1]!, c.dark[1], 0.5, 4500);
  for (let i = 0; i < 170; i++) { const j = (5400 + i) * 3, big = i < 110, w = big ? 0.75 : 0.45; q.galaxies.at.set([c.dark[big ? 0 : 1] + q.seeds[j]! * w, q.seeds[j + 1]! * w, q.seeds[j + 2]! * w], i * 3); }
}
function curve(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, X = (r: number) => 34 + (r / 26) * (w - 44), Y = (v: number) => foot - (v / 275) * (foot - 4);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'right'; for (const v of [100, 200]) { g.fillText(String(v), 28, Y(v)); g.strokeStyle = 'rgba(236,230,216,0.12)'; g.beginPath(); g.moveTo(34, Y(v)); g.lineTo(w - 10, Y(v)); g.stroke(); }
  g.textAlign = 'center'; for (const ly of [0, 20, 40, 60, 80]) g.fillText(ly ? `${ly},000` : '0', Math.max(40, X((ly * 1000) / LY)), h - 7);
  g.fillStyle = '#ffffff'; for (let r = 5; r <= 25; r += 1.25) { g.beginPath(); g.arc(X(r), Y(measured(r)!), 2.4, 0, 7); g.fill(); }
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); for (let r = 0.3; r <= 26; r += 0.2) (r < 0.4 ? g.moveTo : g.lineTo).call(g, X(r), Y(speed(r, dark))); g.stroke();
}
function chart(app: App): void { app.chart(view === 'spin' ? { title: 'Speed: measured (white), possible (gold)', alt: `White dots: measured speeds, almost the same all the way out. Gold line: the speed that the pull can hold, ${n(speed(24, dark))} kilometres a second far out`, height: 135, lift: true, draw: curve } : null); }

export const darkMatter: SceneDef = {
  id: 'dark-matter', q: null, title: 'What is dark matter?', question: 'What is dark matter?',
  answer: [
    'We don’t know. But something is out there that weighs five times as much as everything made of atoms, and gives off no light at all.',
    'Galaxies give it away. Their outer stars go round so fast that the pull of all the stars and gas we can see could not hold them. Yet they stay. Vera Rubin’s careful measurements, in the 1970s, convinced most astronomers.',
    'Here is a galaxy like ours, with its stars moving at the speeds we measure. It starts with only what we can see. Watch what happens, then add dark matter until it holds together.',
  ],
  perView: true,
  setup(app) {
    view = 'spin'; dark = 0; running = true; t = -1; drawn = ''; dots = null; clash = null; begin(app);
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
  },
  views: ([['spin', 'Spin a galaxy'], ['halo', 'Where it is'], ['crash', 'Caught in a crash']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; running = true;
    if (id === 'halo') { dark = 1; begin(a); } else if (id === 'spin') { dark = 0; begin(a); } else { clash ??= clouds(); t = -1; collide(); }
    a.engine.motes.sets = id === 'crash' ? [...clash!.dark, ...clash!.gas, clash!.galaxies] : id === 'halo' ? [dots!.halo, dots!.old, dots!.young] : [dots!.old, dots!.young];
    const tall = a.engine.width < a.engine.height;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The middle', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * (id === 'halo' ? 26 : id === 'crash' ? 14.5 : 10) * (tall ? 1.1 : 1), yaw: -Math.PI / 2, pitch: id === 'spin' ? 0.95 : id === 'halo' ? 0.35 : 0, fov: 45 }, i);
  } })),
  controls: (app) => {
    const truth = (s: string) => ({ type: 'readout' as const, id: 'truth', label: 'How true is it', value: () => s });
    const what = { type: 'readout' as const, id: 'what', label: 'What could it be?', value: () => 'Most likely a kind of particle that nobody has caught yet, though detectors deep underground have been waiting for one for decades. It isn’t dust, dim stars or ordinary gas: those would show up in other ways' };
    if (view === 'spin') return [
      { type: 'slider', id: 'dark', label: 'Dark matter, against the real amount', min: 0, max: 1.5, step: 0.05, get: () => dark, set: (v) => { dark = v; begin(app); running = true; }, format: (v) => `${Math.round(v * 100)}%` },
      { type: 'readout', id: 'state', label: 'What happens', value: () => `${age < 60 ? 'Setting off' : dark < 0.3 ? 'It flies apart' : dark < 0.85 ? 'It spreads and frays' : dark < 1.2 ? 'It holds together' : 'It is squeezed inward'}. ${n(age)} million years gone, and ${Math.round(strayed(stars!) * 100)}% of the stars have strayed outside` },
      { type: 'buttons', id: 'do', label: '', actions: [{ id: 'again', label: 'Start again', run: () => { begin(app); running = true; } }] },
      { type: 'toggle', id: 'run', label: 'Let it turn', get: () => running, set: (v) => { running = v; } },
      { type: 'readout', id: 'fit', label: 'Does it match?', value: () => { const off = fit(dark); return `${off < 6 ? 'Yes. The gold line runs through the white dots, which are real stars in our galaxy' : `No. The gold line is off by about ${n(off)} km a second`}`; } },
      { type: 'readout', id: 'who', label: 'Who found out', value: () => 'Vera Rubin and Kent Ford measured how fast Andromeda turns, in 1970, and then many more galaxies. They all did the same. Fritz Zwicky had found the first hint in the 1930s, in a cluster of galaxies' },
      truth('The speeds are measured ones for the Milky Way. The amounts of stars, gas and dark matter are a simple model that fits them. The stars here pull on nothing: they only follow the pull of the whole. A real galaxy without dark matter would have settled at lower speeds, and not flown apart'),
    ];
    if (view === 'halo') return [
      { type: 'readout', id: 'where', label: 'Where it is', value: () => 'All round us, in a huge fuzzy ball, thickest in the middle. The bright galaxy is only the part that lights up' },
      { type: 'readout', id: 'much', label: 'How much', value: () => `Within ${n(75 * LY)} light-years of the middle: ${n(haloMass(75) / 1e9)} billion Suns of dark matter, and only ${n(SEEN / 1e9)} billion of stars and gas` },
      { type: 'readout', id: 'here', label: 'Out where we live', value: () => `Dark matter does ${Math.round((1 - seenShare(8.2)) * 100)}% of the pulling, and we go round once in ${n(lap(8.2))} million years at ${n(speed(8.2), 3)} km a second. Without it, only ${n(visible(8.2), 3)} km a second would hold us` },
      { type: 'readout', id: 'you', label: 'Is it here now?', value: () => 'Very likely it streams through you all the time. But it is so thin that all of it inside the whole Earth would weigh less than a kilogram' },
      what, truth('Purple stands for something with no colour at all. How far out it reaches, and whether it is quite round, are less certain. A few scientists think that gravity itself works differently at great distances instead, but no such idea yet explains everything that dark matter does'),
    ];
    return [
      { type: 'slider', id: 'time', label: 'Before and after', min: -1, max: 1, step: 0.02, get: () => t, set: (v) => { t = v; running = false; collide(); }, format: (v) => (v < -0.15 ? 'Closing in' : v < 0.15 ? 'Passing through' : v < 0.97 ? 'Moving apart' : 'As we see it') },
      { type: 'toggle', id: 'run', label: 'Run it', get: () => running, set: (v) => { running = v; if (v && t >= 1) t = -1; } },
      { type: 'readout', id: 'story', label: 'What happened', value: () => (t < -0.15 ? 'Two clusters, each of hundreds of galaxies, fall together. Most of their ordinary matter is hot gas (pink) between the galaxies' : t < 0.2 ? 'The galaxies slip past each other, with room to spare. The clouds of gas can’t: they run into each other and drag' : 'The gas is left behind in the middle. But most of the weight (blue) has gone straight on, with the galaxies') },
      { type: 'readout', id: 'how', label: 'How can we see the blue?', value: () => 'By what it does to light. Weight bends light, so the shapes of galaxies far behind come out stretched. The stretching shows where the weight is' },
      { type: 'readout', id: 'mean', label: 'Why it matters', value: () => 'If there were no dark matter, the weight should be where the gas is. It isn’t. So it is hard to explain this by saying that we have gravity wrong' },
      what, truth('A sketch of the Bullet Cluster, 3.7 billion light-years away, about 150 million years after its two parts passed through each other. The positions are simplified, and the colours follow the famous picture'),
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.05, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'crash') { t = Math.min(1, t + dt * 0.22); collide(); if (t >= 1) running = false; }
      else { const step = dt * 45; advance(stars!, step, dark); age += step; place(); if (view === 'spin' && age > 1500) running = false; }
    }
    const key = `${view}/${dark}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || view === 'spin') return [];
    const tag = (key: string, text: string, at: Vec3, offset = 14): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'halo') return [tag('dm-g', 'The stars', [0, -0.6, 0], 24), tag('dm-h', 'Dark matter', [0, 5.6, 0], -10)];
    if (t < 0.4) return [];
    const c = crash(t); return [tag('dm-w', 'Most of the weight', [c.dark[1], 1, 0], -14), tag('dm-x', 'Hot gas', [(c.gas[0] + c.gas[1]) / 2, -1.1, 0], 14)];
  },
};
