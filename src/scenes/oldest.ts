import { AGE, ageAt, BOX, CLEAR, farNow, farThen, growth, KELVIN, sizeAt } from '../core/seeds';
import { fromGalactic } from '../core/skylight';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import { WEB_AT, WEB_KM } from '../render/web';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Earth radii on the stage for the whole way out to the oldest light. */
const EDGE = 6, OUT = farNow(CLEAR), START = ageAt(CLEAR);
/** MoM-z14, the farthest galaxy confirmed so far: its light has been stretched 15.44 times. */
const RECORD = 1 / 15.44;
const RINGS = [
  { a: sizeAt(AGE - 5), name: '5 billion years ago, just before the Sun' }, { a: sizeAt(AGE - 10), name: '10 billion years ago' },
  { a: RECORD, name: 'Farthest galaxy known' }, { a: CLEAR, name: 'The oldest light' },
];
let view = 'sky';
/** Powers of ten of extra contrast. */
let boost = 3.8;
/** Share of the way through history, on a scale that gives early times room. */
let along = 1;
let trip = 0;
let playing = true;
let last = 0;

const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const ageOf = (s: number) => START * (AGE / START) ** s;
const years = (g: number) => (g < 0.001 ? `${num(g * 1e6)},000 years`.replace(/,000,000 years$/, ' million years') : g < 1 ? `${num(g * 1000)} million years` : `${num(g, 3)} billion years`);
/** Even steps of history for the light's trip, slower at the start where more happens. */
const tripAge = () => START + (AGE - START) * trip ** 1.6;
const spot = (r: number, a: number): Vec3 => [Math.cos(a) * r, 0, -Math.sin(a) * r];
/** The light comes in along this direction. */
const WAY = 0.5;
const at = (a: number) => (farNow(a) / OUT) * EDGE;

function open(app: App, id: string): void {
  view = id;
  app.engine.skylight.visible = id === 'sky';
  app.engine.web.visible = id === 'grow';
  app.options({ constellations: false, constellationNames: false, stars: id === 'path', galaxy: false });
}

export const oldest: SceneDef = {
  id: 'oldest-light', q: null, title: 'The oldest light', question: 'What is the farthest thing we can see?',
  answer: [
    'A glow that fills the whole sky, left over from when the universe was young. Our eyes can’t see it, but a radio dish pointed at any empty patch of sky picks it up. It is called the cosmic microwave background.',
    'Looking far away is looking back in time, because light takes time to arrive. Look far enough and you reach a time before there were any galaxies or stars, when everything was filled with hot, glowing fog. About 370,000 years after the start the fog cleared, and light could travel freely for the first time. That light is still arriving.',
    'It is a wall we can’t see past, not an edge. The universe goes on beyond it, but nothing that shone earlier got through the fog.',
    'The glow is almost perfectly even. Its faint blotches differ by about one part in 100,000. Yet those tiny differences are where everything came from: slightly crowded places pulled in more, and more, until they became galaxies, stars and us.',
  ],
  perView: true,
  setup(app) {
    boost = 3.8; along = 1; trip = 0; playing = true;
    app.rate(0);
    app.options({ ground: false, atmosphere: false, orbits: false, bodyNames: false, starNames: false, deepSky: false, armNames: false, only: [] });
    app.engine.skylight.band = 'oldest';
    app.engine.skylight.split = 0;
    const l = app.engine.lines, on = (pts: () => Vec3[]) => () => (view === 'path' ? pts().map(onStage) : []);
    RINGS.forEach((r, i) => { const wall = i === RINGS.length - 1; l.set(`old-${i}`, { space: 'world', color: wall ? '#ff9d5c' : '#8fa3c8', width: wall ? 9 : 1.6, alpha: wall ? 0.95 : 0.6, pts: on(() => Array.from({ length: 129 }, (_, k) => spot(at(r.a), (k / 64) * Math.PI))) }); });
    l.set('old-way', { space: 'world', color: '#f0c15a', width: 3, alpha: 1, trail: true, pts: on(() => [spot(EDGE, WAY), spot(at(sizeAt(tripAge())), WAY)]) });
  },
  views: [
    { id: 'sky', label: 'All around you', go: (a, i) => { open(a, 'sky'); a.go(skyView(a.today, fromGalactic(60, 45), fromGalactic(0, 90), 95), i); } },
    { id: 'path', label: 'How far, how long ago', go: (a, i) => { open(a, 'path'); a.go({ mode: 'orbit', target: { kind: 'point', name: 'Us', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 29 * (a.engine.width < a.engine.height ? 1.8 : 1), yaw: -Math.PI / 2, pitch: 1.1, fov: 40 }, i); } },
    { id: 'grow', label: 'From blotches to galaxies', go: (a, i) => { open(a, 'grow'); a.go({ mode: 'orbit', target: { kind: 'point', name: 'A slice of universe', pos: WEB_AT, min: kmToAu(WEB_KM) * 0.1 }, dist: kmToAu(WEB_KM) * 1.3 * (a.engine.width < a.engine.height ? 1.6 : 1), yaw: 0.6, pitch: 0.95, fov: 45 }, i); } },
  ],
  controls: () => (view === 'sky' ? [
    { type: 'slider', id: 'boost', label: 'Contrast', min: 0, max: 4, step: 0.02, get: () => boost, set: (v) => { boost = v; }, format: (v) => (v < 0.02 ? 'as it really is' : `${num(10 ** v)} times stronger`) },
    { type: 'readout', id: 'looks', label: 'What you see', value: () => (boost < 2 ? 'A perfectly even glow. Nothing in nature that we know of is smoother over such a distance' : boost < 3.2 ? 'The first faint blotches' : 'Red places are a little warmer than average, blue ones a little cooler. Each blotch is bigger than any galaxy') },
    { type: 'readout', id: 'cold', label: 'How warm', value: () => `${KELVIN.toFixed(3)} degrees above the coldest possible. When it set out it was about 3,000 degrees, like the filament of an old light bulb. Space has stretched ${num(1 / CLEAR, 3)} times since, and stretched the light with it` },
    { type: 'readout', id: 'tv', label: 'You may have met it', value: () => 'About one speck in a hundred of the snow on an old, untuned television was this light' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'This is the measured sky, from NASA’s WMAP spacecraft. The colours stand for temperature. Our own galaxy’s glow has been taken out, not quite perfectly: it left a thin line of specks. The sky’s largest pattern, caused by our own motion, was taken out too' },
  ] : view === 'path' ? [
    { type: 'slider', id: 'trip', label: 'The light', min: 0, max: 1, step: 0.002, get: () => trip, set: (v) => { trip = v; playing = false; }, format: () => `${years(tripAge())} after the start` },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'gap', label: 'Still to go, at that time', value: () => { const a = sizeAt(tripAge()), g = farThen(a); return trip > 0.998 ? 'None. It has just arrived' : `${g < 1 ? `${num(g * 1000)} million` : `${num(g)} billion`} light-years. ${a < 0.38 ? 'It is heading for us, but space is stretching faster than light can cross it, so the gap is growing' : 'Now it is gaining on us'}`; } },
    { type: 'readout', id: 'start', label: 'The odd thing', value: () => `The place it came from was only ${num(farThen(CLEAR) * 1000)} million light-years away when it set out. That place is now ${num(OUT)} billion light-years off. The light took ${num(AGE - START, 3)} billion years` },
    { type: 'readout', id: 'record', label: 'Farthest galaxy known', value: () => `MoM-z14, confirmed with the Webb telescope. We see it ${num(ageAt(RECORD) * 1000)} million years after the start. It is now about ${num(farNow(RECORD))} billion light-years away` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The rings are to scale, by where things are today. Everyone in the universe is at the middle of a ring like this. The wall is just as far as light has had time to come' },
  ] : [
    { type: 'slider', id: 'along', label: 'Age of the universe', min: 0, max: 1, step: 0.002, get: () => along, set: (v) => { along = v; playing = false; }, format: (v) => years(ageOf(v)) },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'what', label: 'What is happening', value: () => { const t = ageOf(along); return t < 0.003 ? 'The fog has just cleared. Hot gas glows orange, almost perfectly even' : t < 0.15 ? 'The dark ages. The glow has faded and there are no stars yet. Slowly, the crowded places grow more crowded' : t < 1 ? 'The first stars and galaxies light up, where the crowding is worst' : t < 9 ? 'Gravity draws matter into sheets, threads and knots. Galaxies form along them' : 'The cosmic web. Clusters of galaxies sit where threads meet, and between them are great empty bubbles. Space now stretches too fast for much more to gather'; } },
    { type: 'readout', id: 'lumpy', label: 'How uneven', value: () => { const g = growth(sizeAt(ageOf(along))); return along > 0.999 ? 'As uneven as today' : `${num(1 / g)} times smoother than today`; } },
    { type: 'readout', id: 'close', label: 'How close together', value: () => { const a = sizeAt(ageOf(along)); return a > 0.99 ? `This slice is ${BOX} million light-years across` : `Everything was ${num(1 / a)} times closer together. The slice is drawn the same size all the way through, or it would start as a dot`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'A made-up patch of universe with the measured mix of large and small blotches. The points really drift as gravity would first move them, by a simple rule that blurs the knots. Real computer models show them far sharper. The colours are ours' },
  ]),
  labels(app, f): Label[] {
    if (view !== 'path' || app.engine.travelling) return [];
    const lab = (key: string, text: string, p: Vec3, priority: number, offset = 8): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority, offset });
    return [lab('old-us', 'Us, now', [0, 0, 0], 98), ...RINGS.map((r, i) => lab(`old-r${i}`, r.name, spot(at(r.a), 1.95 - i * 0.12), 90 + i, 0))];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing && view === 'path') trip = trip >= 1 ? 0 : Math.min(1, trip + dt / 16);
    if (playing && view === 'grow') along = along >= 1 ? 0 : Math.min(1, along + dt / 20);
    const e = app.engine;
    e.skylight.tone = 10 ** boost;
    e.web.age = ageOf(along);
    e.marks.marks = view === 'path' ? [{ pos: onStage([0, 0, 0]), color: '#6fa8ff', px: 12 }, { pos: onStage(spot(at(sizeAt(tripAge())), WAY)), color: '#ffe2a0', px: 14 }] : [];
  },
};
