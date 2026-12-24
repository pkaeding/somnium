import { BORN, canTalk, company, GUESSES, nearest, others, spell, STARS, type Guess } from '../core/drake';
import { galactocentricToWorld, GAL_AXES_WORLD } from '../core/frames';
import { sampleGalaxy } from '../core/galaxy';
import { AU_PER_LY } from '../core/units';
import { addScaled, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { CENTRE, gal } from './galaxy';
import type { SceneDef } from './types';

/** Where on the ring to hang the label: clear of the bright middle. */
const SPOT: Vec3 = addScaled(scale(GAL_AXES_WORLD[0], 0.5), GAL_AXES_WORLD[1], 0.866);
const DOTS = 900;
const POOL = DOTS * 4;
/** Seconds for one lifetime, as shown. */
const LIFE = 9;
let guess: Guess = { ...GUESSES.middling };
let view = 'galaxy';
let time = 0;
let running = true;
let last = 0;
let places: Vec3[] | null = null;
const spots = (): Vec3[] => (places ??= (() => { const s = sampleGalaxy(POOL, 77).position; return Array.from({ length: POOL }, (_, i) => galactocentricToWorld([s[i * 3]!, s[i * 3 + 1]!, s[i * 3 + 2]!])); })());
const big = (v: number): string => (v >= 1e9 ? `${Number((v / 1e9).toPrecision(2))} billion` : v >= 1e6 ? `${Number((v / 1e6).toPrecision(2))} million` : Number(v.toPrecision(2)).toLocaleString('en-US'));
const share = (v: number): string => (v >= 0.995 ? 'every one' : v >= 0.1 ? `${Math.round(v * 100)} in 100` : `1 in ${big(1 / v)}`);
const count = () => others(guess);
const lit = () => Math.min(DOTS, Math.round(count()));
const log = (id: string, label: string, min: number, max: number, get: () => number, set: (v: number) => void, format: (v: number) => string) =>
  ({ type: 'slider' as const, id, label, min, max, step: 0.01, get: () => Math.log10(get()), set: (v: number) => set(10 ** v), format: (v: number) => format(10 ** v) });

export const neighbours: SceneDef = {
  id: 'how-many-neighbours', q: null, title: 'How many neighbours?', question: 'How many other civilisations might be out there?',
  answer: [
    'Nobody knows. But in 1961 the astronomer Frank Drake wrote down what you would have to know. How many stars have a mild world? How often does life begin? How often does it learn to build radios? And how long does it last? It is now called the Drake equation.',
    'Set your own guesses, and see your galaxy. We have measured the first of them, roughly. For the rest we have one example: us.',
    'Try lasting. If they are gone in a few thousand years, then however often they arise, there are few at any one time, and they live and die without meeting.',
    'People who are equally well informed get answers from “millions” to “only us”. That is the point of the sum. It does not give the answer. It shows which things we don’t know.',
  ],
  perView: true,
  setup(app) {
    guess = { ...GUESSES.middling }; time = 0; running = true;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, armNames: false, deepSky: false });
    app.engine.lines.set('nb-ring', { space: 'world', color: '#8fc7ff', width: 2, alpha: 0.85, dashes: 60, pts: () => { const d = nearest(count()); return d ? circle([0, 0, 0], GAL_AXES_WORLD[2], d * AU_PER_LY) : []; } });
  },
  views: [
    { id: 'galaxy', label: 'The whole galaxy', go: (a, i) => { view = 'galaxy'; a.go(gal(CENTRE, 105000 * (a.engine.width < a.engine.height ? 1.3 : 1), 165, 58), i); } },
    { id: 'near', label: 'The nearest', go: (a, i) => { view = 'near'; a.go(gal({ kind: 'point', name: 'The Sun', pos: [0, 0, 0], min: AU_PER_LY }, Math.max(12, (nearest(count()) ?? 20000) * 3.6) * (a.engine.width < a.engine.height ? 1.4 : 1), 165, 40), i); } },
  ],
  controls: (app) => {
    const near = (f: () => void) => { f(); if (view === 'near') app.showView('near', true); };
    const set = (k: keyof Guess) => (v: number) => { guess = { ...guess, [k]: v }; };
    return [
      { type: 'readout', id: 'count', label: 'Others in the galaxy right now', value: () => { const c = count(); return c >= 1 ? `About ${big(c)}` : `Probably none. The chance of even one is ${share(company(c))}`; } },
      { type: 'buttons', id: 'try', label: 'Try a guess that is', actions: ([['hopeful', 'Hopeful'], ['middling', 'In between'], ['lonely', 'Lonely']] as const).map(([id, label]) => ({ id, label, run: () => near(() => { guess = { ...GUESSES[id] }; }) })) },
      log('mild', 'Stars with a mild, rocky world', -2, 0, () => guess.mild, set('mild'), share),
      log('life', 'Of those worlds, life begins on', -10, 0, () => guess.life, set('life'), share),
      log('radio', 'Of those, someone builds radios on', -6, 0, () => guess.radio, set('radio'), share),
      log('years', 'And they last', 2, 9, () => guess.years, set('years'), (v) => `${big(v)} years`),
      { type: 'readout', id: 'near', label: 'The nearest', value: () => { const d = nearest(count()); return d ? `Likely within ${big(d)} light-years. That is the dashed ring` : 'There is probably nobody to be near'; } },
      { type: 'readout', id: 'talk', label: 'Could we talk?', value: () => { const d = nearest(count()); return !d ? 'With whom?' : canTalk(d, guess.years) ? `Yes, slowly. A question and its answer take ${big(2 * d)} years` : `No. A question and its answer take ${big(2 * d)} years, and they last only ${big(guess.years)}`; } },
      { type: 'toggle', id: 'run', label: 'Let time pass', get: () => running, set: (v) => { running = v; } },
      { type: 'readout', id: 'known', label: 'What we do know', value: () => `About ${BORN} stars a year are born in our galaxy, out of some ${big(STARS)}. A mild rocky world goes round perhaps one star in ten, or as many as half. We have listened to a tiny part of the sky, and have heard nobody` },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The sum is simple, and the guesses are yours. Dots are put at random where the stars are, and nobody has been found at any of them. ${count() > DOTS ? `Each dot stands for about ${big(count() / DOTS)}. ` : ''}A lifetime passes every ${LIFE} seconds. “Likely” means an even chance, if they are spread about like the stars` },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running) time += dt / LIFE;
    const p = spots(), k = lit();
    app.engine.marks.marks = [
      ...Array.from({ length: k }, (_, i) => { const { turn, age } = spell(i, time); return { pos: p[(i + turn * 977) % POOL]!, color: age < 0.12 ? '#ffffff' : '#ffc36b', px: k > 200 ? 8 : k > 30 ? 15 : 28, alpha: Math.min(1, age * 12, (1 - age) * 7) }; }),
      ...(view === 'near' && nearest(count()) ? [{ pos: scale(SPOT, nearest(count())! * AU_PER_LY), color: '#ffc36b', px: 24 }] : []),
      { pos: [0, 0, 0] as Vec3, color: '#7fd0ff', px: 28 },
    ];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const d = nearest(count()), out: Label[] = [{ key: 'nb-us', text: 'Us', dir: sub([0, 0, 0], f.eye), kind: 'place', priority: 120, offset: 8 }];
    if (d) out.push({ key: 'nb-near', text: `${view === 'near' ? 'The nearest, perhaps: ' : ''}${big(d)} light-years`, dir: sub(scale(SPOT, d * AU_PER_LY), f.eye), kind: 'place', priority: 110, offset: 6 });
    return out;
  },
};
