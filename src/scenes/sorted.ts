import { rng } from '../core/galaxy';
import { across, GROUPS, heat, height, pickStars, shares, type Group } from '../core/sorted';
import { SUN_ABS_MAG } from '../core/stars';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Colours, from cool to hot, and where each starts. */
const TINTS = [['#ff8a5a', 0], ['#ffb36b', 3900], ['#ffe0a0', 5200], ['#fff6e6', 6200], ['#dfe8ff', 7600], ['#a9c4ff', 10500]] as const;
const W = 1.25, H = 1.3;
let group: Group = 'seen';
let mix = 0;
let running = true;
let last = 0;
let drawn = -1;
let part = { main: 0, giant: 0, white: 0 };
let count = 0;
let sets: { from: Float32Array; to: Float32Array; at: Float32Array; color: string }[] = [];
function sort(app: App): void {
  const c = app.engine.catalog, list = pickStars(c, group), r = rng(83), put: number[][] = TINTS.map(() => []); part = shares(c, list); count = list.length; drawn = -1;
  for (const i of list) { const k = heat(c, i); let t = 0; TINTS.forEach(([, from], n) => { if (k >= from) t = n; }); put[t]!.push(i); }
  sets = put.map((ids, t) => {
    const from = new Float32Array(ids.length * 3), to = new Float32Array(ids.length * 3);
    ids.forEach((i, n) => { const a = r() * 2 * Math.PI, z = r() * 2 - 1, q = 1.25 * Math.cbrt(r()), s = Math.sqrt(1 - z * z); from.set([q * s * Math.cos(a), q * z, q * s * Math.sin(a)], n * 3); to.set([across(heat(c, i)) * W, height(c.absMag[i]!) * H, 0], n * 3); });
    return { from, to, at: from.slice(), color: TINTS[t]![0] };
  });
}
const pct = (v: number) => (v < 0.005 ? 'Almost none' : `${Math.round(v * 100)} in every 100`);

export const sorted: SceneDef = {
  id: 'pattern-in-the-stars', q: null, title: 'The pattern in the stars', question: 'Is there a hidden pattern in the stars?',
  answer: [
    'Yes, but not in where they are. Sort them by how hot they are and how brightly they truly shine, and they fall into a few neat crowds. Most lie on one long band.',
    'This chart is the Hertzsprung–Russell diagram. Ejnar Hertzsprung and Henry Norris Russell found it separately, just over a hundred years ago, and it turned out to be the key to how stars live.',
    'The long band is the main sequence: stars busy turning hydrogen into helium, as the Sun is. The more a star weighs, the higher up it sits. When its fuel runs low it leaves the band and swells into a giant, top right. In the end most shrink to white dwarfs, bottom left.',
  ],
  setup(app) { group = 'seen'; mix = 0; running = true; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); sort(app);
    app.engine.lines.set('so-x', { space: 'world', color: '#b9b3a6', width: 1.4, alpha: 0.8, pts: () => (mix > 0.6 ? ([[-W * 1.1, H * 1.08, 0], [-W * 1.1, -H * 1.08, 0], [W * 1.1, -H * 1.08, 0]] as Vec3[]).map(onStage) : []) }); },
  views: [{ id: 'sort', label: 'Sort them', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'slider', id: 'mix', label: 'Sorted', min: 0, max: 1, step: 0.01, get: () => mix, set: (v) => { mix = v; running = false; }, format: (v) => (v === 0 ? 'not yet' : v === 1 ? 'all' : `${Math.round(v * 100)}%`) },
    { type: 'toggle', id: 'run', label: 'Sort them for me', get: () => running, set: (v) => { running = v; if (v && mix >= 1) mix = 0; } },
    { type: 'choice', id: 'group', label: 'Which stars', options: GROUPS.map((g) => ({ value: g.id, label: g.label })), get: () => group, set: (v) => { group = v as Group; sort(app); app.refresh(); } },
    { type: 'readout', id: 'count', label: 'Drawn here', value: () => `${count.toLocaleString('en-US')} real stars` },
    { type: 'readout', id: 'giants', label: 'Giants among them', value: () => `${pct(part.giant)}. ${group === 'seen' ? 'Giants are rare, but they shine so hard that they fill our sky. Try the nearest stars instead' : group === 'near' ? 'These are what stars are mostly like: small, cool and red. Not one red dwarf can be seen without a telescope' : 'The faint red ones are far too few here. They are too dim to have been listed from far away'}` },
    { type: 'readout', id: 'white', label: 'White dwarfs', value: () => `${pct(part.white)}. They are burnt-out stars, white-hot but no bigger than the Earth, and so very dim` },
    { type: 'readout', id: 'odd', label: 'Cool, and yet bright?', value: () => 'Then it must be huge. Each patch of a red star shines weakly, so only a giant can be both. That is how the chart shows size as well' },
    { type: 'readout', id: 'age', label: 'It also tells the time', value: () => 'Heavy stars use up their fuel first. So in a cluster, where all were born together, see how far down the band the stars have started to leave, and you know its age' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Each dot is a real star, put where its measured colour and distance say. Stars with no measured colour are left out. Before sorting they are only scattered at random, not in their true places. Colours are stronger than by eye' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { mix = Math.min(1, mix + dt / 7); if (mix >= 1) running = false; }
    if (mix !== drawn) { drawn = mix; const k = mix * mix * (3 - 2 * mix); for (const s of sets) for (let i = 0; i < s.at.length; i++) s.at[i] = s.from[i]! + (s.to[i]! - s.from[i]!) * k; }
    app.engine.motes.sets = sets.filter((s) => s.at.length).map((s) => ({ at: s.at, color: s.color, px: group === 'near' ? 9 : 3.4, alpha: group === 'near' ? 0.9 : (group === 'seen' ? 0.34 : 0.2) + 0.25 * (1 - mix) }));
    app.engine.marks.marks = mix > 0.95 ? [{ pos: onStage([across(5772) * W, height(SUN_ABS_MAG) * H, 0.02]), color: '#ffe08a', px: 26 }] : [];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling || mix < 0.95) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return [tag('so-s', 'The Sun', [across(5772) * W, height(SUN_ABS_MAG) * H, 0], 24), tag('so-g', 'Giants', [1.0, 1.02, 0]), tag('so-w', 'White dwarfs', [-0.55, -0.85, 0]), tag('so-h', 'Hot', [-1, -H * 1.08, 0], 16), tag('so-c', 'Cool', [1, -H * 1.08, 0], 16), tag('so-b', 'Bright', [-1, H * 1.08, 0], -12)];
  },
};
