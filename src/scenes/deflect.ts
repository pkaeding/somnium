import { APPROACH, ARRIVE, at, blow, CRAFT, DART, EARTH_KM, flyby, gap, NEEDED, plan, pushed, rock, SPEED, warningNeeded, type Craft, type Result } from '../core/deflect';
import { orbitPointE, orbitState } from '../core/kepler';
import { KM_PER_AU } from '../core/units';
import { add, addScaled, cross, len, norm, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { orbitView } from './solar';
import type { SceneDef } from './types';

let view = 'years';
let size = Math.log10(140);
let years = 8;
let craft: Craft = CRAFT[0]!;
let count = 1;
/** Days from arrival, for the long view; hours, for the last stretch; days since the blow, for the real test. */
let day = 0;
let hour = -12;
let since = 0;
let running = true;
let last = 0;
let drawn = '';
const HOURS = 12;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const metres = () => 10 ** size;
let memo: { key: string; r: Result; orbit: ReturnType<typeof pushed>; path: ReturnType<typeof flyby>; need: number | null } | null = null;
function got() {
  const key = `${size}/${years}/${craft.id}/${count}`;
  if (memo?.key !== key) { const r = plan(craft, count, metres(), years); memo = { key, r, orbit: pushed(years, craft.hit ? r.mms : r.mms / 2), path: flyby(r.side), need: warningNeeded(craft, count, metres()) }; }
  return memo;
}
const straight = flyby([0, 0, 0]);
const ways = (y: number) => (y >= 1 ? `${n(y, 2)} years` : `${Math.round(y * 12)} months`);
const earth = (app: App): Vec3 => app.engine.positionOf({ kind: 'body', id: 'earth' });
const nearEarth = (app: App, km: Vec3): Vec3 => add(earth(app), scale(km, 1 / KM_PER_AU));
/** Any direction across its path, when there is no shift to show. */
const across = (): Vec3 => { const s = got().r.side; return len(s) > 1 ? norm(s) : norm(cross(APPROACH, [0, 1, 0])); };
const placeAt = (p: ReturnType<typeof flyby>, h: number): Vec3 | null => { const i = p.findIndex((q) => q.h >= h); if (i < 0) return null; if (i === 0) return p[0]!.r; const [a, b] = [p[i - 1]!, p[i]!], u = (h - a.h) / (b.h - a.h); return addScaled(scale(a.r, 1 - u), b.r, u); };
const PAIR = 1.6;
const lapAt = (hours: number, d: number) => ((d * 24) / hours) * 2 * Math.PI;
const spot = (a: number, r = PAIR): Vec3 => [r * Math.cos(a), 0, r * Math.sin(a)];
function chart(app: App): void {
  if (view !== 'years') { app.chart(null); return; }
  const g = got(), top = Math.max(NEEDED * 1.6, gap(g.orbit, 0));
  app.chart({ title: 'How far off its old path', alt: `The gap grows year by year. A shift of about ${n(NEEDED)} km is enough to miss`, height: 135, lift: true, draw: (c) => drawRecord(c, {
    from: -years, to: 0, cursor: Math.min(0, day / 365.25), ticks: [-years, -years / 2, 0], tick: (t) => (t === 0 ? 'arrival' : `${ways(-t)} before`), rows: [{ name: 'Gap (up to the shift by arrival)', color: '#7fd0a0', value: (t) => gap(g.orbit, t * 365.25), say: (v) => `${n(v)} km`, range: [0, top] }] }) });
}
const verdict = (): string => { const { r } = got(); return r.hits ? `It still hits. The path has moved ${n(len(r.side))} km, and it needs ${n(NEEDED)}` : `It misses, by ${n(r.near - EARTH_KM)} km`; };

export const deflect: SceneDef = {
  id: 'move-an-asteroid', q: null, title: 'Moving an asteroid', question: 'Could we push an asteroid out of the way?',
  answer: [
    'Yes, if we see it coming. You don’t blow it up. You give it a nudge, years ahead, so small that an ant could outrun it, and let time do the rest.',
    'A nudge changes how long it takes to go round the Sun. Each lap it runs a little earlier or later, and the gap adds up. By the day it should have hit, it crosses our path when we are not there.',
    'It has been tried. In 2022 a craft called DART hit a harmless rock, Dimorphos, on purpose, and it moved more than expected. Europe’s Hera reached the same rock in November 2026, to see what the blow did.',
    'So the hard part is not the push. It is finding the rock in time. Slide the warning down to a year and see how little can be done.',
  ],
  perView: true,
  setup(app) {
    size = Math.log10(140); years = 8; craft = CRAFT[0]!; count = 5; drawn = '';
    app.rate(0);
    const L = app.engine.lines, orbit = (o: typeof rock) => Array.from({ length: 181 }, (_, i) => orbitPointE(o, (i / 90) * Math.PI));
    L.set('df-orbit', { space: 'world', color: '#ff9e61', width: 1.6, alpha: 0.8, pts: () => (view === 'years' ? orbit(rock) : []) });
    L.set('df-old', { space: 'world', color: '#ff9e61', width: 2, alpha: 0.9, dashes: 60, pts: (): Vec3[] => (view === 'last' ? straight.map((p) => nearEarth(app, p.r)) : []) });
    L.set('df-new', { space: 'world', color: '#7fd0a0', width: 2.6, alpha: 1, pts: () => (view === 'last' ? got().path.map((p) => nearEarth(app, p.r)) : []) });
    L.set('df-ring', { space: 'world', color: '#ff7a6b', width: 1.5, alpha: 0.8, dashes: 50, pts: () => (view === 'last' ? circle(earth(app), norm(APPROACH), NEEDED / KM_PER_AU) : []) });
    L.set('df-dart', { space: 'world', color: '#8fc7ff', width: 1.5, alpha: 0.7, pts: () => (view === 'real' ? circle([0, 0, 0], [0, 1, 0], PAIR).map(onStage) : []) });
  },
  views: ([['years', 'Years ahead'], ['last', 'The last hours'], ['real', 'The real test']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    const tall = a.engine.width < a.engine.height ? 1.45 : 1;
    view = id; drawn = ''; running = true; day = -years * 365.25; hour = -HOURS; since = 0;
    a.engine.rock.looks = [];
    if (id === 'years') { a.options({ orbits: true, bodyNames: true, starNames: false, only: ['sun', 'venus', 'earth', 'mars'], enlarge: 600, deepSky: false, limitMag: 5 }); a.time(at(day)); a.go(orbitView('sun', 6 * tall, 40, 52), i); return; }
    if (id === 'last') {
      a.options({ orbits: false, bodyNames: true, starNames: false, only: ['sun', 'earth'], enlarge: 1, deepSky: false, limitMag: 5 }); a.time(ARRIVE + hour * 36e5);
      // From the side, with the shift spread across the screen.
      const d = norm(addScaled(cross(norm(APPROACH), across()), norm(APPROACH), -0.35)); a.go({ mode: 'orbit', target: { kind: 'body', id: 'earth' }, dist: (98000 * tall) / KM_PER_AU, yaw: Math.atan2(-d[2], d[0]), pitch: Math.asin(d[1]), fov: 45 }, i); return;
    }
    a.options({ orbits: false, bodyNames: false, starNames: false, only: [], enlarge: 1, deepSky: false, limitMag: 6 }); a.time(DART.when);
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'Didymos', pos: STAGE_AT, min: (STAGE_KM / KM_PER_AU) * 1.5 }, dist: ((STAGE_KM * 8) / KM_PER_AU) * tall, yaw: 0.6, pitch: 0.62, fov: 45 }, i);
  } })),
  controls: (app) => {
    const run = { type: 'toggle' as const, id: 'run', label: 'Keep it moving', get: () => running, set: (v: boolean) => { running = v; if (!v) return; if (day >= 0) day = -years * 365.25; if (hour >= HOURS) hour = -HOURS; } };
    if (view === 'real') return [
      { type: 'slider', id: 'since', label: 'Days since the blow', min: 0, max: 12, step: 0.05, get: () => since, set: (v) => { since = v; running = false; }, format: (v) => v.toFixed(1) },
      run,
      { type: 'readout', id: 'lap', label: 'Time to go round', value: () => 'It took 11 h 55 min before the blow, and 11 h 22 min after. That is 33 minutes less' },
      { type: 'readout', id: 'ahead', label: 'Ahead of where it would have been', value: () => { const h = ((since * 24) / DART.after - (since * 24) / DART.before) * DART.before; return `By ${h < 1 ? `${Math.round(h * 60)} minutes` : `${h.toFixed(1)} hours`} of its old lap. The ring marks where it would have been`; } },
      { type: 'readout', id: 'push', label: 'How big a push', value: () => '2.7 mm a second. The craft weighed 580 kg and struck at 6 km a second. Rubble thrown out behind gave more than twice as much push again as the blow itself' },
      { type: 'readout', id: 'safe', label: 'Was it safe?', value: () => 'Yes. The little moon only goes round its big partner a bit closer in. Neither was, or is, on its way here' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The times are measured, and the sizes and the gap between them are to scale. The lumps are invented' },
    ];
    const plans = [
      { type: 'slider' as const, id: 'years', label: 'How long before', min: 0.25, max: 25, step: 0.25, get: () => years, set: (v: number) => { years = v; if (view === 'years') { day = -v * 365.25; app.time(at(day)); } }, format: ways },
      { type: 'slider' as const, id: 'size', label: 'How big a rock', min: 1.6, max: 3, step: 0.02, get: () => size, set: (v: number) => { size = v; }, format: (v: number) => `${n(10 ** v)} metres` },
      { type: 'choice' as const, id: 'craft', label: 'What to do', options: CRAFT.map((c) => ({ value: c.id, label: c.name })), get: () => craft.id, set: (v: string) => { craft = CRAFT.find((c) => c.id === v)!; } },
      { type: 'slider' as const, id: 'count', label: 'How many craft', min: 1, max: 10, step: 1, get: () => count, set: (v: number) => { count = v; }, format: String },
      { type: 'readout' as const, id: 'result', label: 'What happens', value: () => verdict() },
      { type: 'readout' as const, id: 'push', label: 'The push', value: () => { const m = got().r.mms, b = blow(craft, metres()) * count; return `${m < 0.01 ? 'Under 0.01' : n(m)} mm a second${craft.hit ? '' : ', built up over up to ten years'}. ${b > 1000 ? 'So hard that the rock may shatter, and the pieces could still come our way' : m < 1 ? 'Slower than a snail' : m < 30 ? 'About as fast as a snail or an ant' : 'A slow crawl'}`; } },
      { type: 'readout' as const, id: 'need', label: 'Warning needed', value: () => { const w = got().need; return w === null ? 'More than 25 years, for this rock and this plan. Send more, or bigger' : `About ${ways(w)}, for this rock and this plan`; } },
    ];
    const truth = { type: 'readout' as const, id: 'truth', label: 'How true is it', value: () => `The rock is invented, with the kind of path real ones have, and aimed at the middle of the Earth in April 2050. The paths are worked out from the pull of the Sun, and at the end the Earth. A blow is taken to give 3.6 times the push of the craft alone, as DART’s did. Other rocks may give less. The big craft is imagined: 8 tonnes at 10 km a second` };
    if (view === 'last') return [
      { type: 'slider', id: 'hour', label: 'Hours to go', min: -HOURS, max: HOURS, step: 0.1, get: () => hour, set: (v) => { hour = v; running = false; app.time(ARRIVE + v * 36e5); }, format: (v) => (v <= 0 ? (-v).toFixed(1) : `${v.toFixed(1)} after`) },
      run, ...plans,
      { type: 'readout', id: 'ring', label: 'The red ring', value: () => `Anything crossing inside it gets pulled down. It is wider than the Earth because gravity draws the rock in. It comes at ${SPEED.toFixed(0)} km a second` },
      truth,
    ];
    return [...plans, run, { type: 'readout', id: 'left', label: 'Now', value: () => (day >= -1 ? 'Arrival day' : `${ways(-day / 365.25)} to go. It is ${n(gap(got().orbit, day))} km off its old path, far too little to see here`) }, truth];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'years') { day = Math.min(0, day + dt * Math.max(20, years * 18)); if (day >= 0) running = false; app.time(at(day)); }
      else if (view === 'last') { hour = Math.min(HOURS, hour + dt * 1.6); if (hour >= HOURS) running = false; app.time(ARRIVE + hour * 36e5); }
      else since = (since + dt * 0.18) % 12;
    }
    const e = app.engine;
    if (view === 'years') e.marks.marks = [{ pos: orbitState(got().orbit, day).r, color: '#7fd0a0', px: 18 }];
    else if (view === 'last') { const a = placeAt(straight, hour), b = placeAt(got().path, hour); e.marks.marks = [...(a ? [{ pos: nearEarth(app, a), color: '#ff9e61', px: 12, alpha: 0.7 }] : []), ...(b ? [{ pos: nearEarth(app, b), color: '#7fd0a0', px: 17 }] : [])]; }
    else {
      const k = PAIR / DART.apart, was = lapAt(DART.before, since), is = lapAt(DART.after, since);
      e.rock.looks = [{ axes: [1.06, 0.86, 1.02], lump: 0.05, seed: 2.3, color: '#a39a90', turn: -lapAt(2.26, since), size: (DART.big / 2) * k }, { axes: [1.08, 0.84, 1.05], lump: 0.1, seed: 7.9, color: '#b3a99d', turn: -is, at: spot(is), size: (DART.small / 2) * k }];
      e.marks.marks = [{ pos: onStage(spot(was)), color: '#ff9e61', px: 26, ring: true }];
    }
    const key = `${view}/${memo?.key}/${(day / 30).toFixed(0)}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, priority: number, offset = 10): Label => ({ key, text, dir: sub(p, f.eye), kind: 'place', priority, offset });
    if (view === 'years') return [tag('df-rock', 'The rock', orbitState(got().orbit, day).r, 110)];
    if (view === 'last') { const b = placeAt(got().path, hour); return b ? [tag('df-rock', got().r.hits ? 'The rock' : 'Nudged', nearEarth(app, b), 110)] : []; }
    return [tag('df-was', 'Old place', onStage(spot(lapAt(DART.before, since))), 100, -30), tag('df-is', 'Dimorphos', onStage(spot(lapAt(DART.after, since))), 110, 16), tag('df-big', 'Didymos', onStage([0, 0.62, 0]), 90, -20)];
  },
};
