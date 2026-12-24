import { position } from '../core/ephemeris';
import { speedAt, turnedBy, VISITORS, whereabouts, type Visitor } from '../core/visitors';
import { len, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
let view = 'pass';
let who: Visitor = VISITORS[2]!;
let day = -95;
let running = true;
let last = 0;
const n = (x: number, d = 2) => Number(x.toPrecision(d)).toLocaleString('en-US');
const date = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SPAN = 260;
/** Points close together near the Sun, where the path bends. */
const path = (v: Visitor, a: number, b: number): Vec3[] => Array.from({ length: 241 }, (_, i) => { const u = i / 120 - 1, d = Math.sign(u) * Math.abs(u) ** 2.2 * SPAN * 3; return Math.min(b, Math.max(a, d)); }).filter((d, i, l) => i === 0 || d !== l[i - 1]).map((d) => whereabouts(v, d));
const FACTS: Record<string, { found: string; what: string; came: string }> = {
  oumuamua: { found: 'By Robert Weryk, with the Pan-STARRS telescope in Hawaii, on 19 October 2017. It had already passed the Sun', what: 'Nobody is sure. It was reddish, a few hundred metres long at most, and either very long or very flat. It sped up slightly as it left, probably because gas was coming off it, though none was seen', came: 'From near the bright star Vega, though Vega was not there when it passed. The name is Hawaiian for a messenger from far away' },
  borisov: { found: 'By Gennadiy Borisov, an amateur, at the end of August 2019, with a telescope he had built himself', what: 'A comet, much like our own, with a tail longer than Earth is wide. A piece seems to have broken off in 2020', came: 'From the direction of Cassiopeia' },
  atlas: { found: 'By the ATLAS telescope in Chile, on 1 July 2025', what: 'A comet, unusually rich in carbon dioxide. Its solid middle is probably about a kilometre across or less. Some said it might be a spacecraft; it behaves like a comet', came: 'From the direction of Sagittarius, near the middle of the galaxy. It may be older than the Sun' },
};
const dist = () => len(whereabouts(who, day));
const clock = (app: App) => app.time(who.ms + day * DAY);
const frame = (a: App, i: boolean) => a.go(orbitView('sun', who.id === 'borisov' ? 13 : who.id === 'atlas' ? 9 : 7, 250, 42), i);

export const visitors: SceneDef = {
  id: 'visitors-from-other-stars', q: null, title: 'Visitors from other stars', question: 'Has anything come here from another star?',
  answer: [
    'Yes, three times that we know of: ʻOumuamua, Borisov and ATLAS. Each was a small thing that had drifted between the stars for perhaps billions of years. It fell past the Sun once, and is now on its way out for good.',
    'How do we know they aren’t ours? Speed. Things that belong to the Sun go round in closed loops. These came in too fast for the Sun to hold, so their paths are open, or hyperbolic: in from one side, out at the other.',
    'Many more must pass through unseen. The first was found only in 2017, because only now are our telescopes good enough to spot something so small and quick.',
  ],
  perView: true,
  setup(app) {
    view = 'pass'; who = VISITORS[2]!; day = -95; running = true;
    app.rate(0);
    app.options({ orbits: true, enlarge: 1, only: ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter'], bodyNames: true, starNames: false, deepSky: false, limitMag: 4.5 });
    const L = app.engine.lines;
    for (const v of VISITORS) {
      const on = () => view === 'all' || v === who;
      L.set(`vs-was-${v.id}`, { space: 'world', color: v.color, width: 2.4, alpha: 0.95, pts: () => (on() ? path(v, -SPAN * 3, view === 'all' ? SPAN * 3 : day) : []) });
      L.set(`vs-will-${v.id}`, { space: 'world', color: v.color, width: 1.4, alpha: 0.45, dashes: 120, pts: () => (on() && view === 'pass' ? path(v, day, SPAN * 3) : []) });
    }
    L.set('vs-drop', { space: 'world', color: '#ffffff', width: 1, alpha: 0.35, pts: () => { if (view !== 'pass') return []; const p = whereabouts(who, day); return [p, [p[0], 0, p[2]]]; } });
  },
  views: [
    { id: 'pass', label: 'Watch one go by', go: (a, i) => { view = 'pass'; running = true; clock(a); frame(a, i); } },
    { id: 'all', label: 'All three paths', go: (a, i) => { view = 'all'; a.engine.marks.marks = []; a.time(a.today); a.go(orbitView('sun', 12, 250, 38), i); } },
  ],
  controls: (app) => (view === 'pass' ? [
    { type: 'choice', id: 'who', label: 'Which one', options: VISITORS.map((v) => ({ value: v.id, label: v.name })), get: () => who.id, set: (x) => { who = VISITORS.find((v) => v.id === x)!; day = -95; running = true; clock(app); frame(app, false); } },
    { type: 'slider', id: 'day', label: 'When', min: -SPAN, max: SPAN, step: 1, get: () => day, set: (x) => { day = x; running = false; clock(app); }, format: () => date(who.ms + day * DAY) },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (x) => { running = x; } },
    { type: 'readout', id: 'now', label: 'On that day', value: () => `${dist().toFixed(2)} times as far from the Sun as Earth is, going ${speedAt(who, dist()).toFixed(0)} km a second. ${len(sub(whereabouts(who, day), position('earth', who.ms + day * DAY))).toFixed(1)} times the Sun’s distance from us` },
    { type: 'readout', id: 'found', label: 'Who found it', value: () => FACTS[who.id]!.found },
    { type: 'readout', id: 'what', label: 'What is it', value: () => FACTS[who.id]!.what },
    { type: 'readout', id: 'came', label: 'Where from', value: () => FACTS[who.id]!.came },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The path is worked out from its measured orbit, and the planets are where they really were. Its little pushes from escaping gas are left out. The dot is drawn vastly too big' },
  ] : [
    { type: 'readout', id: 'speeds', label: 'Speed between the stars', value: () => VISITORS.map((v) => `${v.name} ${speedAt(v).toFixed(0)}`).join(', ') + ' km a second' },
    { type: 'readout', id: 'bend', label: 'The faster, the straighter', value: () => `The Sun turned ${VISITORS.map((v) => `${v.name} by ${turnedBy(v).toFixed(0)}°`).join(', ')}` },
    { type: 'readout', id: 'far', label: 'How long between stars?', value: () => `Even the fastest would need about ${n((4.25 * 299792.458) / speedAt(VISITORS[2]!), 2)} years to get here from the nearest star. They come from much farther off` },
    { type: 'readout', id: 'back', label: 'Do we send any out?', value: () => 'Surely. The giant planets threw out great numbers of comets when the Solar System was young. Some may have been somebody else’s visitors' },
    { type: 'readout', id: 'go', label: 'Could we visit one?', value: () => 'Not by chasing it: they are too fast. But a spacecraft could wait in space for the next. Europe is planning one, Comet Interceptor, mainly for new comets of our own' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'All three paths are to scale. They passed in different years: 2017, 2019 and 2025' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (view !== 'pass') return;
    if (running && !app.engine.travelling) { day += dt * 14; if (day > SPAN) day = -SPAN; clock(app); }
    app.engine.marks.marks = [{ pos: whereabouts(who, day), color: who.color, px: 34 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = -20): Label => ({ key, text, dir: sub(at, f.eye), kind: 'place', priority: 110, offset });
    if (view === 'pass') return [tag('vs-w', who.name, whereabouts(who, day))];
    return VISITORS.map((v) => tag(`vs-${v.id}`, v.name, whereabouts(v, v.id === 'atlas' ? 75 : v.id === 'borisov' ? 90 : 60)));
  },
};
