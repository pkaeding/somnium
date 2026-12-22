import { amount, dice, DOTS, dotsFor, ELEMENTS, placeIn, sharesOf, SOURCES, total, type Count } from '../core/made';
import { KM_PER_AU, kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE } from '../render/made';
import type { App } from '../ui/app';
import { drawShares } from '../ui/shares';
import type { SceneDef } from './types';

/** Far below the solar system, out of everyone's way. */
const AT: Vec3 = [0, -2500, 0];
const FOV = 30;
let only = -1;
let by: Count = 'weight';
let running = true;
let lit = 0;

const SHORT = ['The Big Bang', 'Dying stars', 'Heavy stars', 'White dwarfs', 'Neutron stars'];
const el = () => ELEMENTS[only] ?? null;
const tall = (app: App) => app.engine.width < app.engine.height;
/** Half the clear width between the panels, in metres on the stage. */
const reach = ({ engine: { width: w, height: h } }: App) => (5.4 * Math.tan((FOV * Math.PI) / 360) * (w > 900 ? w - 600 : w)) / h;
/** Two each side on a wide screen; above and below on a tall one. */
const spots = (app: App): Vec3[] => (tall(app)
  ? [[0, 0, 0], [-0.62, 1.95, 0], [0.62, 1.95, 0], [-0.7, 0.55, 0], [0.7, 0.55, 0]]
  : ((x) => [[0, 0, 0], [-x, 1.55, 0], [x, 1.55, 0], [-x, 0.45, 0], [x, 0.45, 0]] as Vec3[])(Math.max(0.75, Math.min(1.7, reach(app) - 0.36))));
const pct = (x: number): string => (x <= 0 ? 'none' : x < 0.01 ? 'under 1%' : `${Math.round(x * 100)}%`);
const grams = (g: number): string => (g >= 1000 ? `${Number((g / 1000).toPrecision(2))} kg` : g >= 1 ? `${Number(g.toPrecision(2))} g` : `${Number((g * 1000).toPrecision(2))} mg`);

function arrange(app: App, t: number): void {
  const { made, life } = app.engine;
  const share = sharesOf(el(), by);
  made.at = AT;
  made.sources = spots(app);
  made.only = only;
  made.count = by;
  const at = made.sources.map((p) => onStage(AT, p));
  // A source that gave nothing to this element goes dark.
  const on = (k: number) => (share[k]! > 0 ? 1 : 0.12);
  const spin = (r: number): Vec3 => [r * Math.cos(t * 2.5), r * 0.25 * Math.sin(t * 2.5), r * Math.sin(t * 2.5)];
  const pair = spin(0.09);
  life.balls = [
    { at: at[1]!, km: 0.018 * STAGE, look: 30000 },
    { at: onStage(at[4]!, pair), km: 0.016 * STAGE, look: 20000 }, { at: onStage(at[4]!, [-pair[0], -pair[1], -pair[2]]), km: 0.016 * STAGE, look: 20000 },
  ];
  if (app.viewId !== 'gather') life.balls = [];
  life.shells = app.viewId !== 'gather' ? [] : [
    { at: at[1]!, km: 0.27 * STAGE, glow: on(1), kind: 'drift', since: 5000 },
    { at: at[2]!, km: 0.34 * STAGE, glow: on(2), kind: 'blast', since: 1000 },
    { at: at[3]!, km: 0.24 * STAGE, glow: on(3), kind: 'blast', since: 400 },
    { at: at[4]!, km: 0.2 * STAGE, glow: 0.5 * on(4), kind: 'blast', since: 50 },
  ];
}
function choose(app: App, k: number): void {
  only = k;
  const mine = dotsFor(by).filter((d) => k < 0 || d.element === k).length;
  lit = mine;
  const e = el();
  const { made } = app.engine;
  // Too rare for a dot of its own: light one anyway, coloured by its main source.
  made.spare = e && !mine ? { element: k, at: placeIn(dice(5 + k), e.where), source: e.shares.indexOf(Math.max(...e.shares)) } : null;
  if (app.viewId === 'bars') bars(app);
  else { made.gather = 0; running = true; }
}
const pose = (app: App, wide: boolean) => ({ mode: 'orbit' as const, target: { kind: 'point' as const, name: 'You', pos: onStage(AT, [0, wide ? (tall(app) ? 1.3 : 0.95) : 0.9, 0]), min: kmToAu(0.3 * STAGE) }, dist: ((wide ? (tall(app) ? 5.9 : 5.4) : 4) * STAGE) / KM_PER_AU, yaw: -Math.PI / 2, pitch: 0.02, fov: FOV });
const stage = (app: App, on: boolean): void => { app.engine.made.visible = app.engine.life.visible = on; if (on) app.chart(null); };
const bars = (app: App): void => app.chart({ title: 'Who made what', alt: 'Bars showing, for each element in the body, the share made by each kind of star', height: 520, lift: false,
  draw: (c) => drawShares(c, ELEMENTS.map((e, i) => ({ name: e.name, shares: e.shares, lit: only < 0 || i === only })), SOURCES.map((s) => s.color), SOURCES.map((s) => (s.id === 'rare' ? 'Neutron stars, rare blasts' : s.name))) });

export const madeOf: SceneDef = {
  id: 'made-of', q: null, group: 'Space and life on Earth', title: 'What you are made of', question: 'Are we really made of stardust?',
  answer: [
    'Yes, all but the hydrogen. By weight, about nine tenths of you was made inside stars or as they exploded, and most of that in heavy stars that lived fast and blew up.',
    'The hydrogen is older still. It has been here since the first minutes of the universe. It is so light that it is only a tenth of your weight, but count atoms instead and it is most of you.',
    'Each kind of star has its own trade. Gently dying ones gave much of your carbon and nitrogen. Exploding white dwarfs gave most of the iron in your blood. The iodine in your neck and the trace of gold in you needed something rarer, such as two neutron stars colliding.',
    'All of it was scattered through space, gathered into the cloud that made the Sun and Earth 4.6 billion years ago, and reached you through your food, water and air.',
  ],
  setup(app) {
    by = 'weight'; only = -1; running = true;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, only: [], deepSky: false, galaxy: false, limitMag: 3 });
    app.engine.made.spare = null;
    lit = DOTS;
  },
  views: [
    { id: 'gather', label: 'Where you came from', go: (a, i) => { stage(a, true); a.engine.made.gather = 0; running = true; arrange(a, 0); a.go(pose(a, true), i); } },
    { id: 'you', label: 'You', go: (a, i) => { stage(a, true); a.engine.made.gather = 1; running = false; arrange(a, 0); a.go(pose(a, false), i); } },
    { id: 'bars', label: 'Who made what', go: (a, i) => { stage(a, false); a.go(pose(a, false), i); bars(a); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'element', label: 'Show', options: [{ value: '-1', label: 'All of you' }, ...ELEMENTS.map((e, i) => ({ value: String(i), label: e.name }))], get: () => String(only), set: (v) => choose(app, Number(v)) },
    { type: 'choice', id: 'by', label: 'Count by', options: [{ value: 'weight', label: 'Weight' }, { value: 'atoms', label: 'Number of atoms' }], get: () => by, set: (v) => { by = v as Count; choose(app, only); } },
    { type: 'slider', id: 'gather', label: 'Putting you together', min: 0, max: 1, step: 0.01, get: () => app.engine.made.gather, set: (v) => { if (app.viewId === 'bars') app.showView('gather'); running = false; app.engine.made.gather = v; }, format: (v) => pct(v).replace('none', '0%') },
    { type: 'readout', id: 'have', label: 'How much of you', value: () => { const e = el(); return e ? `${grams(e.grams)} of a 70 kg adult, or ${pct(amount(e, by) / total(by))} by ${by === 'weight' ? 'weight' : 'number of atoms'}` : `Everything: a 70 kg adult, by ${by === 'weight' ? 'weight' : 'number of atoms'}`; } },
    { type: 'readout', id: 'from', label: 'Made by', value: () => sharesOf(el(), by).map((s, k) => ({ s, k })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map(({ s, k }) => `${SOURCES[k]!.name}: ${pct(s)}`).join('. ') },
    { type: 'readout', id: 'how', label: 'Which means', value: () => { const s = sharesOf(el(), by), k = s.indexOf(Math.max(...s)); return `Mostly ${SOURCES[k]!.how}`; } },
    { type: 'readout', id: 'job', label: 'What it does for you', value: () => el()?.job ?? 'Pick an element to see' },
    { type: 'readout', id: 'dots', label: 'The dots', value: () => (lit ? `${lit.toLocaleString('en-US')} of ${DOTS.toLocaleString('en-US')}. Each stands for an equal share of you` : 'Too little to earn even one dot of 6,000, so one big dot stands in for it') },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The amounts are typical, and vary from person to person. The shares come from a computer model of how the galaxy’s stars lived and died. They agree with the Sun for most elements, but could be off by a tenth or more. Star sizes and distances here are only a picture' },
  ],
  labels(app, f) {
    if (app.viewId !== 'gather' || app.engine.travelling) return [];
    const share = sharesOf(el(), by);
    const put = (k: number, p: Vec3, offset: number): Label => ({ key: `src-${k}`, text: `${tall(app) ? SHORT[k]! : SOURCES[k]!.name.replace(' and other rare blasts', '')} ${pct(share[k]!)}`, dir: sub(onStage(AT, p), f.eye), kind: 'place', priority: 90, offset });
    const at = spots(app);
    return [put(0, [0, tall(app) ? 2.3 : 1.95, 0], 0), ...[1, 2, 3, 4].map((k) => put(k, [at[k]![0], at[k]![1] - 0.36, 0], 0))];
  },
  tick(app, f) {
    if (app.viewId === 'bars') return;
    const { made } = app.engine;
    if (running && !app.engine.travelling) { made.gather = Math.min(1, made.gather + f.dt / 9); if (made.gather >= 1) running = false; }
    arrange(app, f.t);
  },
};
