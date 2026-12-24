import { cloud, KINDS, type Kind } from '../core/kinds';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 14000, SMALL = 1500, SIZE = 1.5;
/** Where each kind sits on the fork, and how big it is drawn there. */
const FORK: Record<string, [number, number]> = { round: [-1.62, 0], long: [-0.92, 0], lens: [-0.2, 0], spiral: [0.62, 0.8], open: [1.45, 1.15], barred: [0.95, -0.95], irregular: [-1.2, -1.5] };
let view = 'one';
let kind: Kind = KINDS[3];
let from: Float32Array = new Float32Array(0);
let to: Float32Array = new Float32Array(0);
let old = new Float32Array(0);
let young = new Float32Array(0);
let youth = 0.5;
let mix = 1;
let turn = 0;
let last = 0;
let fork: { old: Float32Array; young: Float32Array; youth: number }[] = [];
const NOTES: Record<string, string> = {
  round: 'A ball of old, reddish stars going every which way. There is almost no gas, so hardly any new stars. The largest galaxies of all are of this kind, such as M87',
  long: 'The same as the round ones, but squashed. We can’t always tell: a cigar seen end-on looks round',
  lens: 'A disc like a spiral’s, but with no arms, and its gas used up or swept away. Halfway between the other two',
  spiral: 'A flat, turning disc rich in gas. New blue stars light up the arms. Andromeda is one',
  open: 'A small middle and wide, ragged arms, with plenty of gas still to use. The Triangulum Galaxy, M33, is one',
  barred: 'A spiral with a bar of stars across its middle. Well over half of all spirals have one, and so does our Milky Way',
  irregular: 'Small, with lots of gas and no plan. Often a bigger neighbour has pulled it about, as ours does to the Magellanic Clouds',
};
function pick(k: Kind): void { kind = k; const at = mix * mix * (3 - 2 * mix), was = from; from = to.length ? to.map((v, i) => was[i]! + (v - was[i]!) * at) : cloud(k, MANY); to = cloud(k, MANY); mix = 0; }

export const kinds: SceneDef = {
  id: 'kinds-of-galaxies', q: null, title: 'Kinds of galaxy', question: 'Why do galaxies come in different shapes?',
  answer: [
    'Because of what has happened to them. A cloud of gas that is left in peace settles into a flat, spinning disc, like pizza dough, and grows arms. When two big discs crash, the order is lost, and a round swarm of old stars is left.',
    'Edwin Hubble sorted them in 1926. His chart, the Hubble tuning fork, has round ellipticals on the handle, and on the two prongs spirals with a bar and spirals without.',
    'He called the ones on the left “early” and on the right “late”, and the names have stuck. But galaxies do not grow along the fork from left to right. If anything, spirals turn into ellipticals.',
  ],
  perView: true,
  setup(app) {
    view = 'one'; turn = 0; to = new Float32Array(0); pick(KINDS[3]); mix = 1; youth = kind.youth; old = new Float32Array((MANY / 2) * 3); young = new Float32Array((MANY / 2) * 3);
    fork = KINDS.map((k) => { const p = cloud(k, SMALL), at = FORK[k.id]!, s = k.flat ? 0.42 : 0.34, tilt = k.flat ? 0 : 0.95; for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!]; p[i] = at[0] + x * s; p[i + 1] = at[1] + (y * Math.cos(tilt) - z * Math.sin(tilt)) * s; p[i + 2] = (y * Math.sin(tilt) + z * Math.cos(tilt)) * s; } return { old: p.slice(0, p.length / 2), young: p.slice(p.length / 2), youth: k.youth }; });
    app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 });
    const L = app.engine.lines, line = (key: string, pts: Vec3[]) => L.set(key, { space: 'world', color: '#8fb8ff', width: 1.4, alpha: 0.35, pts: () => (view === 'fork' ? pts.map(onStage) : []) });
    line('ki-h', [[-1.35, 0, 0], [-1.2, 0, 0]]); line('ki-i', [[-0.6, 0, 0], [-0.45, 0, 0]]); line('ki-a', [[0.02, 0.16, 0], [0.34, 0.5, 0]]); line('ki-c', [[0.92, 0.94, 0], [1.1, 1.0, 0]]); line('ki-b', [[0.02, -0.16, 0], [0.6, -0.66, 0]]);
  },
  views: [
    { id: 'one', label: 'Meet each kind', go: (a: App, i: boolean) => { view = 'one'; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.62, fov: 45 }, i); } },
    { id: 'fork', label: 'The tuning fork', go: (a: App, i: boolean) => { view = 'fork'; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
  ],
  controls: (app) => (view === 'one' ? [
    { type: 'choice', id: 'kind', label: 'Show', options: KINDS.map((k) => ({ value: k.id, label: k.label })), get: () => kind.id, set: (v) => { pick(KINDS.find((k) => k.id === v)!); app.refresh(); } },
    { type: 'readout', id: 'note', label: 'What it is like', value: () => NOTES[kind.id]! },
    { type: 'readout', id: 'code', label: 'Its letter', value: () => `${kind.code}. E is for elliptical, S for spiral, and B for a bar` },
    { type: 'readout', id: 'blue', label: 'Why blue and gold?', value: () => 'Heavy blue stars burn out within a few tens of millions of years. So where there is blue, stars have just been born. Where it’s all gold, the making stopped long ago' },
    { type: 'readout', id: 'crash', label: 'What happens to ours?', value: () => 'If the Milky Way and Andromeda do merge, some billions of years from now, they will most likely end as one big elliptical' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The shapes are typical, not copied from any one galaxy, and drawn with 14,000 dots instead of billions of stars. Real arms are more broken up. Changing from one to another here is only a way to compare them. Colours are stronger than by eye' },
  ] : [
    { type: 'readout', id: 'read', label: 'How to read it', value: () => 'Ellipticals on the left, from round to long. Then the lenticulars, where the fork splits. Plain spirals go up, barred ones down, and the arms open out to the right' },
    { type: 'readout', id: 'odd', label: 'And the one below?', value: () => 'Irregulars fit nowhere, so they are left off the fork. Counted one by one, small and shapeless galaxies are among the commonest' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Hubble’s order is still in use, with more steps added. The sizes here are all alike, but real ones run from a thousand light-years wide to over a million' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (view === 'fork') { app.engine.motes.sets = fork.flatMap((k) => [{ at: k.old, color: '#ffcf8a', px: 4, alpha: 0.4 }, { at: k.young, color: '#8fb4ff', px: 4, alpha: 0.15 + 0.6 * k.youth }]); return; }
    mix = Math.min(1, mix + dt / 2); turn += dt * 0.12; youth += (kind.youth - youth) * Math.min(1, dt * 2); const k = mix * mix * (3 - 2 * mix), c = Math.cos(turn), s = Math.sin(turn), half = (MANY / 2) * 3;
    for (let i = 0; i < to.length; i += 3) { const x = (from[i]! + (to[i]! - from[i]!) * k) * SIZE, y = (from[i + 1]! + (to[i + 1]! - from[i + 1]!) * k) * SIZE, z = (from[i + 2]! + (to[i + 2]! - from[i + 2]!) * k) * SIZE, o = i < half ? old : young, j = i < half ? i : i - half; o[j] = x * c - z * s; o[j + 1] = y; o[j + 2] = x * s + z * c; }
    app.engine.motes.sets = [{ at: old, color: '#ffcf8a', px: 5, alpha: 0.26 }, { at: young, color: '#8fb4ff', px: 5, alpha: 0.02 + 0.6 * youth }];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling || view !== 'fork') return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return KINDS.map((k) => tag(`ki-${k.id}`, k.code === 'Irr' ? 'Irregular' : k.code, [FORK[k.id]![0], FORK[k.id]![1] - 0.42, 0], 6)); },
};
