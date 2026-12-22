import { apart, centre, run, SPAN, start, type Future } from '../core/collision';
import { AU_PER_KPC } from '../core/units';
import { lerp, sub, type Vec3 } from '../core/vec';
import { deg, type OrbitView } from '../core/view';
import { GALAXY_COLORS } from '../render/collision';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawFutures, type Track } from '../ui/futures';
import type { SceneDef } from './types';

const MANY = 200;
const LY_PER_KPC = 3261.56;
const NAMES = ['Milky Way', 'Andromeda', 'Triangulum', 'Large Magellanic Cloud'] as const;
const HIT = '#ff8f6b', MISS = '#6fa8ff';
let which = 0;
let t = 0;
let running = true;
let follow = true;
let lastDist = 0;
let drawn = '';
let future: Future | null = null;
/** Kept between visits: the same start always gives the same futures. */
const tracks: (Track & { at: number | null })[] = [];

const HUB = { kind: 'point' as const, name: 'Between the galaxies', pos: [0, 0, 0] as Vec3, min: 20 * AU_PER_KPC };
const gapOf = (f: Future): number[] => Array.from({ length: 201 }, (_, i) => apart(f, (i * SPAN) / 200));
const load = (app: App, n: number): void => {
  which = n;
  future = run(start(n), undefined, 5);
  app.engine.collision.show(future);
  t = 0;
  running = follow = true;
  drawn = '';
};
/** Far enough back to hold both galaxies. */
const FOV = 50;
const roomFor = ({ viewId, engine: { width: w, height: h } }: App, gap: number): number => {
  // Half the clear width between the panels, seen from one unit away.
  const half = (Math.tan(deg(FOV / 2)) * (w > 900 ? w - 600 : w)) / h;
  // The big graph leaves less height.
  return (Math.max((gap * 0.8) / half, 80) + 50) * (viewId === 'many' ? 1.7 : 1) * AU_PER_KPC;
};
const pose = (app: App): OrbitView => {
  place(app);
  lastDist = roomFor(app, apart(future!, t));
  return { mode: 'orbit', target: HUB, dist: lastDist, yaw: deg(28), pitch: deg(24), fov: FOV, pole: 'galactic' };
};
/** The time on show: held back while the stars catch up. */
const now = (app: App): number => Math.min(t, app.engine.collision.reach);
const place = (app: App): void => {
  const c = app.engine.collision, at = now(app);
  c.t = t;
  HUB.pos = c.toWorld(lerp(centre(future!, 0, at), centre(future!, 1, at), 0.5));
};
const chart = (app: App): void => {
  const big = app.viewId === 'many';
  app.chart({ title: 'How far apart, in this future and in others', alt: 'Graph of the distance between the Milky Way and Andromeda over the next ten billion years in many possible futures. About half end in a merger', height: big ? 380 : 190, lift: true,
    draw: (c) => drawFutures(c, tracks, { gap: gapOf(future!), at: t }, { span: SPAN, top: 1100, hit: HIT, miss: MISS, yTicks: [[306.6, '1 million light-years'], [613.2, '2'], [919.8, '3']], xTicks: [[0, 'now'], [2500, ''], [5000, '5 billion years'], [10000, '10']] }) });
};
const hits = (): number => tracks.filter((x) => x.crash).length;
const billion = (my: number): string => `${(my / 1000).toFixed(1)} billion years`;
const jump = (app: App, want: (x: Track & { at: number | null }) => boolean): void => {
  for (let i = 1; i <= tracks.length; i++) { const n = ((which + i - 1) % tracks.length) + 1; if (want(tracks[n - 1]!)) { load(app, n); break; } }
  app.showView('watch');
};

export const collision: SceneDef = {
  id: 'collision', q: null, title: 'The next big collision', question: 'Will our galaxy crash into Andromeda?',
  answer: [
    'Perhaps. For years the answer was a firm yes, in about 4 or 5 billion years. A study in 2025 took every measurement with its uncertainty and found the odds are close to even over the next 10 billion years, and that a crash within 5 billion is very unlikely.',
    'Andromeda is heading our way at about 110 km a second. What is hard to measure is how fast it slides sideways, and small errors there grow over billions of years. The two smaller galaxies matter too: Triangulum nudges Andromeda toward us, and the Large Magellanic Cloud pulls us aside.',
    'If the galaxies do meet, hardly any stars will hit each other. The gaps between them are too great. They swing past, tear out long tails of stars, fall back, and settle into one big round galaxy.',
    'Every future here is worked out as you watch, with the measurements shuffled within their errors. Try a few.',
  ],
  setup(app) {
    app.rate(0);
    app.engine.maxDist = 2e12;
    app.options({ orbits: false, bodyNames: false, only: [], deepSky: false, galaxy: false, stars: false });
    app.engine.collision.visible = true;
    load(app, 0);
    NAMES.forEach((name, i) => app.engine.lines.set(`way-${name}`, { space: 'world', color: GALAXY_COLORS[i]!, width: 1.6, alpha: 0.5, trail: true,
      pts: () => ((t) => (t < 60 ? [] : Array.from({ length: 90 }, (_, k) => app.engine.collision.toWorld(centre(future!, i, Math.max(0, t - 3500) + ((t - Math.max(0, t - 3500)) * k) / 89)))))(now(app)) }));
  },
  views: [
    { id: 'watch', label: 'Watch one future', go: (a, i) => { follow = true; if (t >= SPAN) t = 0; running = true; a.go(pose(a), i); chart(a); } },
    { id: 'many', label: '200 futures', go: (a, i) => { running = false; a.go(pose(a), i); chart(a); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'when', label: 'Time from now', min: 0, max: SPAN, step: 10, get: () => t, set: (v) => { running = false; t = v; place(app); if (app.viewId === 'many') chart(app); }, format: (v) => (v ? billion(v) : 'now') },
    { type: 'toggle', id: 'play', label: 'Play', get: () => running, set: (v) => { if (v && app.viewId === 'many') app.showView('watch'); if (v && t >= SPAN) t = 0; running = v; } },
    { type: 'buttons', id: 'jump', label: 'Another future', actions: [
      { id: 'best', label: 'The best guess', run: () => { load(app, 0); app.showView('watch'); } },
      { id: 'hit', label: 'A crash', run: () => jump(app, (x) => x.crash) },
      { id: 'miss', label: 'A miss', run: () => jump(app, (x) => !x.crash) },
    ] },
    { type: 'readout', id: 'fate', label: 'In this future', value: () => { const f = future!; return `${which ? `Number ${which} of ${MANY}. ` : 'Every measurement at its best value. '}${f.crash !== null ? `They merge in about ${billion(f.crash)}` : `They do not merge in 10 billion years. The closest they come is ${Number((f.closest * LY_PER_KPC).toPrecision(2)).toLocaleString('en-US')} light-years`}`; } },
    { type: 'readout', id: 'gap', label: 'Distance now shown', value: () => (future!.crash !== null && t > future!.crash + 500 ? 'None. They are one galaxy now' : `${Number((apart(future!, t) * LY_PER_KPC).toPrecision(2)).toLocaleString('en-US')} light-years`) },
    { type: 'readout', id: 'odds', label: 'The odds', value: () => (tracks.length ? `${hits()} of ${tracks.length} futures end in a merger${tracks.length < MANY ? ' so far' : ''}` : 'Working them out') },
    { type: 'readout', id: 'sky', label: 'Andromeda in our sky', value: () => { const a = (2 * Math.atan(23.3 / Math.max(1, apart(future!, t))) * 180) / Math.PI; return a > 100 ? 'All around us' : `About ${a < 10 ? a.toFixed(0) : (Math.round(a / 5) * 5).toString()}° wide, or ${Number((a / 0.52).toPrecision(1))} full Moons side by side`; } },
    { type: 'readout', id: 'sun', label: 'And the Sun?', value: () => (t < 1000 ? 'Shining much as today' : t < 5000 ? 'Slowly brightening. Earth will grow too hot for life long before any crash' : t < 7600 ? 'Running out of fuel and starting to swell' : 'Dead: a small, cooling ember') },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The paths follow the method of the 2025 study and land close to its odds. The smaller galaxies and the darkness between are simplified. The stars are 4,880 weightless specks standing in for hundreds of billions, and no gas or newborn stars are shown. The colours only tell the galaxies apart' },
  ],
  labels(app, f) {
    if (app.engine.travelling || !future) return [];
    const c = app.engine.collision, t = now(app);
    return NAMES.flatMap((text, i): Label[] => {
      // Once two have merged, one name is enough.
      const m = future!.merged.find((x) => x.b === i && x.at + 500 < t);
      if (m) return [];
      const crash = i === 0 && future!.crash !== null && t > future!.crash + 500;
      return [{ key: `g-${text}`, text: crash ? 'One new galaxy' : text, dir: sub(c.toWorld(centre(future!, i, t)), f.eye), kind: 'place', priority: 95 - i * 5, offset: 20 }];
    });
  },
  tick(app, f) {
    // Work through the other futures a little at a time.
    if (tracks.length < MANY && !app.engine.travelling) {
      const stop = performance.now() + 7;
      do { const x = run(start(tracks.length + 1), undefined, 50, 2); tracks.push({ gap: gapOf(x), crash: x.crash !== null, at: x.crash }); } while (tracks.length < MANY && performance.now() < stop);
      if (tracks.length === MANY) drawn = '';
    }
    if (!future) return;
    if (running && !app.engine.travelling) { t = Math.min(SPAN, app.engine.collision.reach, t + Math.min(f.dt, 0.1) * 260); if (t >= SPAN) running = false; }
    place(app);
    const v = app.engine.view;
    if (v.mode === 'orbit' && v.target === HUB && !app.engine.travelling) {
      // Zooming by hand takes over from the automatic framing.
      if (Math.abs(v.dist / lastDist - 1) > 1e-6) follow = false;
      if (follow) v.dist += (roomFor(app, apart(future, now(app))) - v.dist) * Math.min(1, f.dt * (running ? 1.5 : 6));
      lastDist = v.dist;
    }
    const key = `${Math.round(t / 25)}|${which}|${tracks.length === MANY ? 1 : Math.floor(tracks.length / 25)}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
