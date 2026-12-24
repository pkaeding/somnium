import { crossings, dipFound, dipSignal, FOUND, hours, light, luck, orbit, scatter, speed, starCircle, TOOLS, wobble, wobbleFound, wobbleSignal, WORLDS, type Tool, type World } from '../core/hunt';
import { DEG, kmToAu } from '../core/units';
import { add, scale, type Vec3 } from '../core/vec';
import { HUNT_AT, starKm } from '../render/hunt';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawReadings } from '../ui/readings';
import type { SceneDef } from './types';

const YEAR = 365.25;
let world: World = WORLDS[0]!;
let tool: Tool = TOOLS[1]!;
let days = 90;
let playing = true;
/** How far through the stretch on show, 0 to 1. */
let along = 0;
let last = 0;
let drawn = '';

const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const every = (d: number) => (d < 2 ? `${(d * 24).toFixed(0)} hours` : d < 100 ? `${num(d, 3)} days` : d < 500 ? `${d.toFixed(0)} days` : `${(d / YEAR).toFixed(1)} years`);
const wobbling = (app: App) => app.viewId === 'wobble';
/** Half the stretch of time shown round a crossing, in hours. */
const reach = () => (hours(world) || (world.period * 24) / (Math.PI * orbit(world)) * 1.6) * 1.1;
const nowHours = () => (along * 2 - 1) * reach();
const phaseNow = (app: App) => (wobbling(app) ? along : nowHours() / 24 / world.period);
const percent = (share: number) => (share >= 0.001 ? `${num(share * 100)}%` : `${num(share * 1e6)} parts in a million`);

function chart(app: App): void {
  if (wobbling(app)) {
    const K = wobble(world), n = 40, noise = tool.ms / Math.sqrt(Math.max(days / 2 / n, 1 / n)), top = Math.max(K * 1.4, noise * 2.6);
    const seen = Math.min(1, days / world.period);
    const points = Array.from({ length: n }, (_, i): [number, number] => { const p = (i + 0.5) / n; return [p, speed(world, p) + noise * scatter(i + 90)]; }).filter(([p]) => p <= seen);
    app.chart({ title: 'Speed of the star. Dots: measured. Line: the truth', alt: 'Measured speeds of the star toward and away from us over one orbit, with their scatter, and the true curve', height: 200, lift: true, draw: (c) => drawReadings(c, {
      from: 0, to: 1, low: -top, high: top, points, error: noise, curve: (p) => speed(world, p), cursor: along, ticks: [0, 0.5, 1], tick: (t) => (t === 0 ? 'start' : t === 1 ? `after ${every(world.period)}` : 'half way'), top: `away from us, ${num(top)} m/s`, bottom: `toward us, ${num(top)} m/s` }) });
    return;
  }
  const H = reach(), n = 48, stack = Math.max(0, hours(world) ? crossings(world, days) : Math.floor(days / world.period)), bin = (2 * H) / n;
  const noise = stack ? tool.ppm / 1e6 / Math.sqrt(stack * bin) : 0, deep = 1 - light(world, 0), span = Math.max(deep * 1.35, noise * 4, 1e-6);
  const points = stack ? Array.from({ length: n }, (_, i): [number, number] => { const h = -H + (i + 0.5) * bin; return [h, light(world, h / 24 / world.period) + noise * scatter(i)]; }) : [];
  app.chart({ title: stack ? `Light from the star, ${stack === 1 ? 'one pass' : `${stack.toLocaleString('en-US')} passes stacked`}` : 'No pass seen yet. Watch for longer', alt: 'Brightness of the star around the time the planet passes, with the scatter of the measurements and the true curve', height: 200, lift: true, draw: (c) => drawReadings(c, {
    from: -H, to: H, low: 1 - span, high: 1 + span * 0.4, points, error: noise, curve: (h) => light(world, h / 24 / world.period), cursor: nowHours(), ticks: [-H, 0, H].map((t) => t * 0.98), tick: (t) => (Math.abs(t) < 1e-6 ? 'middle' : `${Math.abs(t).toFixed(1)} hours ${t < 0 ? 'before' : 'after'}`), top: 'full brightness is the flat part', bottom: `${percent(span)} dimmer` }) });
}
/** Star radii between the eye and the star. */
const back = (app: App) => {
  const narrow = app.engine.width < app.engine.height ? 1.8 : 1;
  return narrow * (wobbling(app) ? 24 : hours(world) ? 9 : 9 * (1 + orbit(world) * Math.cos(world.tilt * DEG) * 0.55));
};
function show(app: App, instant: boolean): void {
  const h = app.engine.hunt, u = kmToAu(starKm(world));
  h.world = world; h.mode = wobbling(app) ? 'wobble' : 'dip'; h.phase = phaseNow(app);
  app.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, deepSky: false, enlarge: 1, only: [] });
  app.go({ mode: 'orbit', target: { kind: 'point', name: world.star, pos: HUNT_AT, min: u * 2 }, dist: u * back(app), yaw: -Math.PI / 2 + (wobbling(app) ? 0.7 : 0), pitch: wobbling(app) ? 0.6 : 0, fov: 40 }, instant);
  drawn = '';
  chart(app);
}
const again = (app: App) => { along = 0; show(app, true); };

export const hunt: SceneDef = {
  id: 'hidden-worlds', q: null, title: 'Finding hidden worlds', question: 'How do we find planets we can’t see?',
  answer: [
    'By watching their stars. A planet beside its star is lost in the glare, like a moth beside a searchlight. But it gives itself away in two ways: it can block a little of the light, and it always pulls the star about.',
    `The dip: if the orbit is lined up with us, the star dims each time the planet crosses. That is a transit, and it is how about three in four of the nearly ${(Math.ceil(FOUND.all / 100) * 100).toLocaleString('en-US')} planets we know of were found.`,
    'The wobble, or radial velocity method: planet and star circle the balance point between them. The star’s light shifts a little toward blue as it comes our way and toward red as it goes. The first planet of a Sun-like star was found like this in 1995.',
    'Both ways favour big planets close to their stars. An Earth hides about one ten-thousandth of its star’s light, once a year, and only if it is lined up. So the lists are full of strange, hot giants, and that says as much about our searching as about what is out there.',
  ],
  setup(app) {
    world = WORLDS[0]!; tool = TOOLS[1]!; days = 90; playing = true; along = 0; drawn = '';
    app.rate(0);
    const e = app.engine, u = () => kmToAu(starKm(world)), at = (p: Vec3) => add(HUNT_AT, scale(p, u()));
    const ring = (r: number) => () => (wobbling(app) ? Array.from({ length: 97 }, (_, i) => at([Math.sin(i / 48 * Math.PI) * r, 0, Math.cos(i / 48 * Math.PI) * r])) : []);
    e.lines.set('planet-path', { space: 'world', color: '#8fa3c8', width: 1.5, alpha: 0.6, pts: ring(4.2) });
    // The star's own colour change is far too slight to see, so an arrow stands in for it.
    const arrow = (way: 1 | -1) => () => {
      if (!wobbling(app)) return [];
      const v = -speed(world, along) / wobble(world);
      if (v * way < 0.05) return [];
      const s = e.hunt.spots(1).star, z = s[2] + Math.sign(v), tip: Vec3 = [s[0], 0, z + v * 2];
      return [at([s[0], 0, z]), at(tip), at([tip[0] - 0.22, 0, tip[2] - 0.35 * Math.sign(v)]), at(tip), at([tip[0] + 0.22, 0, tip[2] - 0.35 * Math.sign(v)])];
    };
    e.lines.set('toward', { space: 'world', color: '#6fa8ff', width: 4, alpha: 1, pts: arrow(1) });
    e.lines.set('away', { space: 'world', color: '#ff7a5c', width: 4, alpha: 1, pts: arrow(-1) });
    e.lines.set('to-us', { space: 'world', color: '#f0c15a', width: 1.5, alpha: 0.7, dashes: 12, pts: () => (wobbling(app) ? [at([0, 0, 4.4]), at([0, 0, 7.5])] : []) });
  },
  views: [
    { id: 'dip', label: 'The dip', go: (a, i) => show(a, i) },
    { id: 'wobble', label: 'The wobble', go: (a, i) => show(a, i) },
  ],
  controls: (app) => [
    { type: 'choice', id: 'world', label: 'Planet', options: WORLDS.map((w) => ({ value: w.id, label: w.name })), get: () => world.id, set: (v) => { world = WORLDS.find((w) => w.id === v)!; again(app); } },
    { type: 'choice', id: 'tool', label: 'Watching with', options: TOOLS.map((t) => ({ value: t.id, label: t.name })), get: () => tool.id, set: (v) => { tool = TOOLS.find((t) => t.id === v)!; drawn = ''; } },
    { type: 'slider', id: 'days', label: 'Watching for', min: Math.log10(5), max: Math.log10(40 * YEAR), step: 0.005, get: () => Math.log10(days), set: (v) => { days = 10 ** v; drawn = ''; }, format: (v) => (10 ** v < 60 ? `${(10 ** v).toFixed(0)} days` : 10 ** v < 2 * YEAR ? `${(10 ** v / 30.44).toFixed(0)} months` : `${(10 ** v / YEAR).toFixed(1)} years`) },
    { type: 'readout', id: 'found', label: 'Have you found it?', value: () => {
      if (wobbling(app)) {
        if (wobbleFound(world, tool, days)) return 'Yes. The wobble stands clear of the scatter';
        return days < world.period ? `No. One orbit takes ${every(world.period)}, and you have to follow it all the way round` : `No. The wobble is lost in the scatter${wobbleSignal(world, tool, days) > 3 ? ', but only just' : ''}`;
      }
      if (!hours(world)) return 'No, and you never will this way. Its path misses the star as we see it. Try the wobble';
      if (dipFound(world, tool, days)) return 'Yes. The dip stands clear of the scatter';
      const n = crossings(world, days);
      return n < 3 ? `No. It has crossed ${n === 0 ? 'no times' : n === 1 ? 'once' : 'twice'}, and you need three to be sure` : `No. The dip is lost in the scatter${dipSignal(world, tool, days) > 3 ? ', but only just' : ''}`;
    } },
    { type: 'readout', id: 'size', label: 'What there is to see', value: () => (wobbling(app)
      ? `The star moves at up to ${num(wobble(world))} m/s${wobble(world) < 1 ? ', slower than a tortoise' : wobble(world) < 2.5 ? ', a walking pace' : wobble(world) < 15 ? ', about as fast as a runner or a cyclist' : ''}, round a circle ${num(starCircle(world))} km in radius`
      : hours(world) ? `The star dims by ${percent(1 - light(world, 0))} for ${num(hours(world))} hours, once every ${every(world.period)}` : `Nothing. The planet goes round every ${every(world.period)} without crossing`) },
    { type: 'readout', id: 'luck', label: 'Chance of being lined up', value: () => `About 1 in ${num(1 / luck(world))}. For every one we see crossing, there are that many like it that we don’t` },
    { type: 'readout', id: 'about', label: 'About it', value: () => world.note },
    { type: 'slider', id: 'along', label: 'Planet’s place', min: 0, max: 1, step: 0.002, get: () => along, set: (v) => { along = v; playing = false; }, format: () => (wobbling(app) ? `${Math.round(along * 100)}% of the way round` : `${Math.abs(nowHours()).toFixed(1)} hours ${nowHours() < 0 ? 'before' : 'after'} the middle`) },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (wobbling(app)
      ? 'The speeds are real. The picture is a diagram: the star’s circle is drawn far too big and the planet’s orbit far too small'
      : 'The sizes of the planet and star, and the path across it, are to scale. No telescope can see the star as a disc like this. All it gets is the dots below') + '. The scatter is simulated, at roughly what such telescopes manage. Real stars flicker as well, which makes it harder' },
  ],
  labels(app, f): Label[] {
    if (app.engine.travelling) return [];
    const u = kmToAu(starKm(world)), s = app.engine.hunt.spots(back(app));
    const lab = (key: string, text: string, p: Vec3, offset: number, priority: number): Label => { const q = add(HUNT_AT, scale(p, u)); return { key, text, dir: [q[0] - f.eye[0], q[1] - f.eye[1], q[2] - f.eye[2]], kind: 'place', priority, offset }; };
    if (wobbling(app)) return [lab('hunt-us', 'To Earth', [0, 0, 7.7], 10, 95), lab('hunt-star', world.star === 'the Sun' ? 'The Sun' : world.star, [s.star[0], -1.1, s.star[2]], 10, 94), lab('hunt-planet', 'Planet', [s.planet[0], -0.3, s.planet[2]], 8, 93)];
    return hours(world) ? [] : [lab('hunt-planet', 'Planet, passing by', s.planet, 12, 93)];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing) along = (along + dt / 9) % 1;
    app.engine.hunt.phase = phaseNow(app);
    // Its night side faces us, so off the star's disc it is black on black. Ring it.
    app.engine.marks.marks = !wobbling(app) && !hours(world) ? [{ pos: add(HUNT_AT, scale(app.engine.hunt.spots(back(app)).planet, kmToAu(starKm(world)))), color: '#f0c15a', px: 18, alpha: 0.9, ring: true }] : [];
    const key = `${world.id}|${tool.id}|${Math.round(days * 10)}|${Math.round(along * 200)}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
