import { HOLE_STARS, holeKg, holeStar, inWords, EARTH_KG, SYSTEMS, weigh, wouldTake, type HoleStar } from '../core/weigh';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { Mark } from '../render/marks';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const WIDE = 2.05;
let view = 'planet';
let which = 'jupiter';
let moon = 0;
/** Your guess: powers of ten of Earth's weight. */
let guess = 1.5;
let turns = 0;
let ghost = 0;
let year = 2002;
let running = true;
let last = 0;
const system = () => SYSTEMS.find((s) => s.id === (view === 'sun' ? 'sun' : which))!;
const mover = () => system().round[Math.min(moon, system().round.length - 1)]!;
const kg = () => EARTH_KG * 10 ** guess;
const off = () => kg() / weigh(mover());
const right = () => Math.abs(off() - 1) < 0.05;
const n = (v: number, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US');
const time = (days: number) => (days < 2 ? `${n(days * 24)} hours` : `${n(days)} days`);
const scale = () => WIDE / system().round.at(-1)!.far;
const place = (far: number, turn: number): Vec3 => [far * Math.cos(turn * 2 * Math.PI), 0, -far * Math.sin(turn * 2 * Math.PI)];
/** Thousandths of a second of arc to stage units. East is to the left, as on any sky map. */
const HOLE = 0.0095, MID: Vec3 = [-0.75, -0.3, 0];
const onSky = (s: HoleStar, y: number): Vec3 => { const p = holeStar(s, y).at; return [MID[0] - p[0] * HOLE, MID[1] + p[1] * HOLE, p[2] * HOLE]; };
function start(id: string): void { which = id; moon = 0; turns = 0; ghost = 0; guess = Math.round((Math.log10(system().known / EARTH_KG) - 0.7) * 100) / 100; }

export const weighing: SceneDef = {
  id: 'weigh-a-planet', q: null, title: 'How to weigh a planet', question: 'How do you weigh a planet?',
  answer: [
    'You watch something go round it. The heavier the middle, the harder it pulls, and the faster a moon must go to stay up.',
    'So you need only two things: how far out the moon is, and how long it takes to go round. Nothing else matters, not even how heavy the moon is. This is Kepler’s third law at work.',
    'Try it. Slide your guess until the ring keeps step with the moon. Then use the same trick on the Sun, and on something nobody can see.',
  ],
  perView: true,
  setup(app) {
    view = 'planet'; start('jupiter'); year = 2002; running = true;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 5, deepSky: false });
    const L = app.engine.lines;
    for (let i = 0; i < 4; i++) L.set(`wg-${i}`, { space: 'world', color: '#ece6d8', width: 1.2, alpha: 0.35, pts: () => { const m = system().round[i]; return view === 'hole' || !m ? [] : circle([0, 0, 0], [0, 1, 0], m.far * scale()).map(onStage); } });
    HOLE_STARS.forEach((s, i) => L.set(`wg-h${i}`, { space: 'world', color: s.color, width: 1.4, alpha: 0.6, pts: () => (view === 'hole' ? Array.from({ length: 161 }, (_, k) => onStage(onSky(s, s.near + (s.years * (k / 160 - 0.5))))) : []) }));
  },
  views: ([['planet', 'A planet'], ['sun', 'The Sun'], ['hole', 'Something invisible']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; running = true; moon = 0; if (id !== 'hole') start(which); if (id === 'sun') { moon = 2; guess = 4.6; }
    a.engine.marks.marks = []; a.engine.stage.balls = [];
    const tall = a.engine.width < a.engine.height;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The middle', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * (tall ? 10 : 9), yaw: -Math.PI / 2, pitch: id === 'hole' ? 0 : 0.95, fov: 45 }, i);
  } })),
  controls: (app) => {
    const truth = (s: string) => ({ type: 'readout' as const, id: 'truth', label: 'How true is it', value: () => s });
    if (view === 'hole') return [
      { type: 'slider', id: 'year', label: 'Year', min: 1995, max: 2035, step: 0.05, get: () => year, set: (v) => { year = v; running = false; }, format: (v) => v.toFixed(1) },
      { type: 'toggle', id: 'run', label: 'Let the years pass', get: () => running, set: (v) => { running = v; } },
      { type: 'readout', id: 'speed', label: 'S2 is moving at', value: () => { const s = holeStar(HOLE_STARS[0]!, year); return `${n(s.speed, 2)} km a second${s.speed > 5000 ? `, ${(s.speed / 2998).toFixed(1)}% of the speed of light` : ''}`; } },
      { type: 'readout', id: 'mass', label: 'What the middle weighs', value: () => HOLE_STARS.map((s) => `By ${s.name}: ${inWords(holeKg(s))}`).join('. ') },
      { type: 'readout', id: 'what', label: 'What is it?', value: () => 'There is nothing to see there. S2 passes just four times as far from it as Neptune is from the Sun, and is not disturbed. Four million Suns in so small a space can only be a black hole. This work won a share of the 2020 Nobel Prize in Physics' },
      truth('These are three real stars at the middle of our galaxy, on the paths fitted to 25 years of measurements. They are drawn as we see them from Earth, with sizes and colours made up. The small differences between the answers are the errors in the measurements'),
    ];
    return [
      ...(view === 'planet' ? [{ type: 'choice' as const, id: 'which', label: 'Planet', options: SYSTEMS.filter((s) => s.id !== 'sun').map((s) => ({ value: s.id, label: s.name })), get: () => which, set: (v: string) => { start(v); app.refresh(); } }] : []),
      { type: 'choice', id: 'moon', label: 'Watch', options: system().round.map((m, i) => ({ value: String(i), label: m.name })), get: () => String(moon), set: (v) => { moon = Number(v); turns = ghost = 0; } },
      { type: 'readout', id: 'measure', label: 'What you measure', value: () => `${mover().name} is ${n(mover().far)} km out, and goes round in ${time(mover().days)}` },
      { type: 'slider', id: 'guess', label: `Your guess for ${view === 'sun' ? 'the Sun' : 'the planet'}`, min: -2, max: 6.5, step: 0.01, get: () => guess, set: (v) => { guess = v; ghost = turns; }, format: () => inWords(kg()) },
      { type: 'readout', id: 'verdict', label: 'Is it right?', value: () => (right() ? `Yes. The ring keeps step. ${system().name} weighs ${inWords(system().known)}` : off() > 1 ? `Too heavy. Something would have to go round in ${time(wouldTake(mover(), kg()))}, so the ring runs ahead` : `Too light. Something would take ${time(wouldTake(mover(), kg()))} to go round, so the ring falls behind`) },
      { type: 'buttons', id: 'do', label: '', actions: [{ id: 'solve', label: 'Work it out', run: () => { guess = Math.log10(weigh(mover()) / EARTH_KG); ghost = turns; app.refresh(); } }, { id: 'again', label: 'Line them up again', run: () => { ghost = turns; } }] },
      { type: 'readout', id: 'how', label: 'The sum', value: () => 'Multiply the distance by itself, twice over. Divide by the time, multiplied by itself. Every moon of a planet gives the same number, and that number tells you the weight. Newton showed why' },
      { type: 'readout', id: 'more', label: view === 'sun' ? 'Beyond the Sun' : 'What if it has no moon?', value: () => (view === 'sun' ? 'Two stars that circle each other can be weighed in the same way. That is how we know what most kinds of star weigh' : 'Mercury and Venus have none. We weighed them by how much they bent the paths of passing spacecraft') },
      truth(`Distances and times are real, and the paths are drawn as circles. ${view === 'sun' ? 'The Sun is drawn about fifteen times too big.' : 'The planet is drawn to scale with them, or a little larger so that you can see it.'} The dots are far too big`),
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'hole') {
      if (running) { year += dt * 1.1; if (year > 2035) year = 1995; }
      app.engine.marks.marks = [{ pos: onStage(MID), color: '#ffffff', px: 16, ring: true, alpha: 0.7 }, ...HOLE_STARS.map((s): Mark => ({ pos: onStage(onSky(s, year)), color: s.color, px: 30 }))];
      return;
    }
    turns += dt / 7; ghost += (dt / 7) * Math.min(12, Math.sqrt(off()));
    const s = system(), m = mover(), k = scale();
    app.engine.stage.balls = [{ id: s.body as 'jupiter', pos: [0, 0, 0], r: Math.max(0.09, BODY[s.body as 'jupiter'].radiusKm * k), spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: s.id === 'sun' ? [9, 9, 9] : [300, 120, 260], ambient: 0.08 }];
    app.engine.marks.marks = [...s.round.map((r): Mark => ({ pos: onStage(place(r.far * k, (turns * m.days) / r.days)), color: r.color, px: r === m ? 34 : 18, alpha: r === m ? 1 : 0.55 })), { pos: onStage(place(m.far * k, ghost)), color: right() ? '#9be28c' : '#ff7a6b', px: 30, ring: true }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'hole') return [tag('wg-c', '?', MID), ...HOLE_STARS.map((s, i) => tag(`wg-s${i}`, s.name, onSky(s, year)))];
    const at = place(mover().far * scale(), turns), g = place(mover().far * scale(), ghost);
    return [tag('wg-m', mover().name, at), ...(Math.hypot(at[0] - g[0], at[2] - g[2]) > 0.5 ? [tag('wg-g', 'Your guess', g, -28)] : [])];
  },
};
