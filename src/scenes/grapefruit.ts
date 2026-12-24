import { cityYears, FAR_SIDE_KM, LIGHT_MODEL, long, LY_MODEL_KM, modelM, NEIGHBOURS, STOPS, travel, type Spot, type Stop } from '../core/grapefruit';
import { probe, probeState } from '../core/probes';
import { position, spin } from '../core/ephemeris';
import { surfaceNormal } from '../core/observer';
import { BODY, isBodyId } from '../data/bodies';
import { CITIES } from '../data/places';
import { KM_PER_AU, kmToAu } from '../core/units';
import { add, addScaled, len, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Kilometres of stage to one metre of the model. */
const METRE = 1e6;
const at = (x: number, y = 0, z = 0): Vec3 => onStage(scale([x, y, z], METRE / STAGE_KM));
const SPOTS = 3;
let view = 'walk';
let stop = 'sun';
let years = NEIGHBOURS[0]!.ly;
let over = 'city';
let where = '';
const voyager = (app: App): Stop => ({ id: 'voyager', name: 'Voyager 1', at: modelM(len(probeState(probe('v1'), app.today)!.r) * KM_PER_AU), wide: 0, like: '' });
const stops = (app: App): Stop[] => [...STOPS, voyager(app)];
const here = (app: App): Stop => stops(app).find((s) => s.id === stop)!;
const upTo = (n: number) => { const s = Math.round(n); return s < 120 ? `${s} seconds` : s < 7200 ? `${Math.round(s / 60)} minutes` : `${(s / 3600).toFixed(1)} hours`; };
const ground = (app: App, p: Spot, lift = 1.004): Vec3 => add(position('earth', app.engine.clock.ms), scale(surfaceNormal(spin('earth', app.engine.clock.ms), p.lat, p.lon), kmToAu(BODY.earth.radiusKm * lift)));
const ring = (app: App, ly: number): Vec3[] => (ly <= 0 || ly * LY_MODEL_KM >= FAR_SIDE_KM ? [] : Array.from({ length: 121 }, (_, i) => ground(app, travel(app.location, i * 3, ly * LY_MODEL_KM))));

function stand(app: App, instant: boolean): void {
  const s = here(app), tall = app.engine.width < app.engine.height ? 1.4 : 1;
  const dist = s.id === 'sun' ? 5 * tall : s.id === 'earth' ? 0.05 : s.id === 'voyager' ? 0.4 : s.wide * 10;
  app.engine.stage.balls = stops(app).filter((q) => q.wide).map((q) => ({
    id: isBodyId(q.id) ? q.id : 'sun', pos: scale([q.at, 0, 0], METRE / STAGE_KM), r: ((q.wide / 2) * METRE) / STAGE_KM, spin: spin(isBodyId(q.id) ? q.id : 'sun', app.today), sun: [0, 0, 0] as Vec3, ambient: 0.42,
  }));
  if (s.id === 'earth') app.engine.stage.balls.push({ id: 'moon', pos: scale([s.at - 0.031, 0.004, 0.0115], METRE / STAGE_KM), r: (modelM(1737.4) * METRE) / STAGE_KM, spin: spin('moon', app.today), sun: [0, 0, 0], ambient: 0.42 });
  app.go({ mode: 'orbit', target: { kind: 'point', name: s.name, pos: at(s.at), min: kmToAu(Math.max(s.wide * 0.8, 0.0004) * METRE) }, dist: kmToAu(dist * METRE), yaw: s.id === 'sun' ? 0.75 : 0.16, pitch: s.id === 'sun' ? 0.16 : 0.07, fov: 50 }, instant);
}
/** Midday where we look, so that the map is lit. */
function fly(app: App, instant: boolean): void {
  where = app.location.name;
  const n = NEIGHBOURS.find((x) => x.id === over), spot = n ? travel(app.location, n.ra, n.ly * LY_MODEL_KM) : app.location;
  app.time(Date.UTC(new Date(app.today).getUTCFullYear(), 3, 1, 12) - spot.lon * 24e4);
  const d = surfaceNormal(spin('earth', app.engine.clock.ms), spot.lat, spot.lon);
  app.go({ mode: 'orbit', target: { kind: 'body', id: 'earth' }, dist: kmToAu(BODY.earth.radiusKm) * 4.8 * (app.engine.width < app.engine.height ? 1.3 : 1), yaw: Math.atan2(-d[2], d[0]), pitch: Math.max(-1.4, Math.min(1.4, Math.asin(d[1]))), fov: 45 }, instant);
}
const SAY: Record<string, string> = {
  sun: 'Everything else in this model could be lost in a handful of gravel',
  mercury: 'A grain of sand, five steps out',
  venus: 'Nearly Earth’s twin, and still a poppy seed',
  earth: 'From here the grapefruit looks exactly as wide as the real Sun does in your sky. The Moon is a speck, a thumb’s width away. That is as far as anyone has ever gone',
  mars: 'The next stop for people, and just seven metres on',
  jupiter: 'The biggest planet is a blueberry, most of a football pitch from the Sun',
  saturn: 'Still inside a good-sized park. The walk is getting long, and there is nothing to see on the way',
  uranus: 'A peppercorn, a quarter of a kilometre out',
  neptune: 'The last of the eight. You have walked nearly four hundred metres past seven tiny things',
  pluto: 'A speck of dust, half a kilometre from its Sun',
  voyager: 'The farthest thing people have ever sent. In November 2026 it became the first to be one light-day from Earth. After 49 years, that is a half-hour stroll',
};

export const grapefruit: SceneDef = {
  id: 'light-year', q: null, title: 'How big is a light-year?', question: 'If the Sun were a grapefruit, how far is the next star?',
  answer: [
    'Shrink the Sun to a grapefruit. Earth is a poppy seed 13 metres away. All the planets fit inside a walk of 400 metres. The next star, Proxima Centauri, is another small fruit, about 3,500 kilometres off, with almost nothing in between.',
    'A light-year is how far light travels in a year. Here it is about 816 kilometres, so light itself creeps along at under 3 centimetres a second. You could outwalk it without trying.',
    'Walk out from the Sun first, stopping at each planet. Then see the model on the map, with the grapefruit in your own city, and send some light on its way.',
    'Space is not full of stars with gaps between them. It is gaps, with a star here and there.',
  ],
  perView: true,
  setup(app) {
    stop = 'sun'; years = NEIGHBOURS[0]!.ly; over = 'city'; where = app.location.name;
    app.rate(0);
    const L = app.engine.lines, walk = (pts: () => Vec3[]) => () => (view === 'walk' ? pts() : []), map = (pts: () => Vec3[]) => () => (view === 'map' ? pts() : []);
    // A path along the ground, a metre below, with a step every ten metres.
    for (const z of [-1, 1]) L.set(`gf-side${z}`, { space: 'world', color: '#8a9c86', width: 1.4, alpha: 0.55, pts: walk(() => [at(-4, -1, z), at(60, -1, z), at(2400, -1, z)]) });
    L.set('gf-steps', { space: 'world', color: '#8a9c86', width: 1, alpha: 0.4, pts: walk(() => { const out: Vec3[] = []; for (let i = 0; i <= 60; i++) { const [a, b] = i % 2 ? [1, -1] : [-1, 1]; out.push(at(i * 10, -1, a), at(i * 10, -1, b)); } return out; }) });
    STOPS.forEach((s) => L.set(`gf-post-${s.id}`, { space: 'world', color: '#a39f97', width: 1.2, alpha: 0.6, pts: walk(() => [at(s.at, -s.wide * 0.55), at(s.at, -1)]) }));
    // Someone 1.7 metres tall, for size.
    L.set('gf-you', { space: 'world', color: '#f0c15a', width: 2, alpha: 0.95, pts: walk(() => {
      const [x, z] = [-0.5, 1], p = (h: number, side = 0) => at(x, h - 1, z + side), head = Array.from({ length: 21 }, (_, i) => p(1.57 + 0.12 * -Math.cos((i / 20) * 6.2832), 0.1 * Math.sin((i / 20) * 6.2832)));
      return [p(0, -0.16), p(0.85), p(0, 0.16), p(0.85), p(1.32), p(0.95, -0.28), p(1.32), p(0.95, 0.28), p(1.32), ...head];
    }) });
    for (let i = 1; i <= 8; i++) L.set(`gf-ly${i}`, { space: 'world', color: '#8fc7ff', width: 1.2, alpha: 0.4, pts: map(() => ring(app, i)) });
    L.set('gf-light', { space: 'world', color: '#ffd98a', width: 3.5, alpha: 1, pts: map(() => ring(app, years)) });
  },
  views: [
    { id: 'walk', label: 'Walk out from the Sun', go: (a, i) => { view = 'walk'; a.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, galaxy: false, limitMag: 4 }); stand(a, i); } },
    { id: 'map', label: 'On the map', go: (a, i) => { view = 'map'; a.engine.stage.balls = []; a.options({ orbits: false, bodyNames: false, starNames: false, only: ['sun', 'earth'], deepSky: false, galaxy: true, limitMag: 5 }); fly(a, i); } },
  ],
  controls: (app) => (view === 'walk' ? [
    { type: 'choice', id: 'stop', label: 'Stop at', options: stops(app).map((s) => ({ value: s.id, label: s.name })), get: () => stop, set: (v) => { stop = v; stand(app, false); } },
    { type: 'buttons', id: 'step', label: '', actions: [{ id: 'next', label: 'Walk on', run: () => { const s = stops(app); stop = s[(s.findIndex((x) => x.id === stop) + 1) % s.length]!.id; stand(app, false); } }] },
    { type: 'readout', id: 'size', label: 'In the model it is', value: () => { const s = here(app); return s.wide ? `${s.like[0]!.toUpperCase()}${s.like.slice(1)}, ${long(s.wide)} across` : 'Far too small to see, even with a microscope'; } },
    { type: 'readout', id: 'far', label: 'You have walked', value: () => (stop === 'sun' ? 'Nowhere yet. This is the start' : `${long(here(app).at)} from the grapefruit`) },
    { type: 'readout', id: 'light', label: 'Light gets here in', value: () => (stop === 'sun' ? 'It starts here, at 2.6 cm a second' : upTo(here(app).at / LIGHT_MODEL)) },
    { type: 'readout', id: 'say', label: 'Look around', value: () => SAY[stop]! },
    { type: 'readout', id: 'next', label: 'And the next star?', value: () => `Keep walking. It is ${long(NEIGHBOURS[0]!.ly * LY_MODEL_KM * 1000)} away` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `One metre here is ${(modelM(1) ** -1 / 1e6).toFixed(1)} million km. Sizes and distances are to the same scale, which almost no picture of the planets manages. Rings mark things too small to see. Real planets are never lined up like this` },
  ] : [
    { type: 'slider', id: 'years', label: 'Light has been travelling for', min: 0, max: 24.4, step: 0.1, get: () => years, set: (v) => { years = v; }, format: (v) => `${v.toFixed(1)} years` },
    { type: 'readout', id: 'reach', label: 'It has got', value: () => {
      const past = NEIGHBOURS.filter((n) => n.ly <= years + 0.05).at(-1);
      return `${long(years * LY_MODEL_KM * 1000)} from ${app.location.name}. ${past ? `It has passed ${past.name}` : 'It has not reached any star yet'}`;
    } },
    { type: 'choice', id: 'over', label: 'Go to', options: [{ value: 'city', label: 'The Sun, in your city' }, ...NEIGHBOURS.filter((n) => n.id !== 'vega').map((n) => ({ value: n.id, label: n.name }))], get: () => over, set: (v) => { over = v; fly(app, false); } },
    { type: 'readout', id: 'star', label: 'That star', value: () => { const n = NEIGHBOURS.find((x) => x.id === over); return n ? `${n.name} is ${n.ly.toFixed(1)} light-years away, or ${long(n.ly * LY_MODEL_KM * 1000)} here` : `The grapefruit is in ${app.location.name}, and every planet is within half a kilometre of it. Change the city at the bottom of the screen`; } },
    { type: 'readout', id: 'cities', label: 'Other cities', value: () => cityYears(app.location, CITIES).slice(0, SPOTS).map((c) => `${c.place.name} is ${c.ly.toFixed(1)}`).join(', ') + ' light-years away' },
    { type: 'readout', id: 'vega', label: 'What does not fit', value: () => `Vega, 25 light-years off. The far side of the Earth is only ${(FAR_SIDE_KM / LY_MODEL_KM).toFixed(1)}. Vega is a nearby star: the Milky Way in this model would be wider than 200 trips to the Moon` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The distances are right, measured over the ground. The directions stand in for real ones, since stars lie up and down as well as around. There are several dozen more small, faint stars in this range that are not shown' },
  ]),
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, priority: number, offset = 8): Label => ({ key, text, dir: sub(p, f.eye), kind: 'place', priority, offset });
    if (view === 'walk') {
      const s = here(app);
      return [
        ...stops(app).filter((q) => q.id !== 'pluto' || stop === 'pluto').map((q) => tag(`gf-${q.id}`, q === s || !q.wide ? q.name : q.id === 'sun' ? `The Sun, ${long(Math.abs(s.at - q.at))} away` : q.name, at(q.at), q.id === s.id ? 120 : q.id === 'sun' ? 119 : 90, q.id === s.id ? 22 : 8)),
        ...(stop === 'earth' ? [tag('gf-moon', 'The Moon', at(s.at - 0.031, 0.004, 0.0115), 118)] : []),
        ...(stop === 'sun' ? [tag('gf-you', 'You', at(-0.5, 0.75, 1), 80, -20)] : []),
      ];
    }
    const e = position('earth', app.engine.clock.ms), front = (p: Vec3) => { const n = sub(p, e), c = sub(f.eye, p); return n[0] * c[0] + n[1] * c[1] + n[2] * c[2] > 0; };
    const all: Label[] = [tag('gf-here', `The Sun, in ${app.location.name}`, ground(app, app.location), 120)];
    for (const n of NEIGHBOURS) if (n.id !== 'vega') all.push(tag(`gf-${n.id}`, `${n.name}, ${n.ly.toFixed(1)}`, ground(app, travel(app.location, n.ra, n.ly * LY_MODEL_KM)), n.id === over ? 119 : 110));
    all.push(tag('gf-one', 'One light-year', ground(app, travel(app.location, 180, LY_MODEL_KM)), 100, 4));
    for (const c of cityYears(app.location, CITIES)) all.push({ ...tag(`gf-c-${c.place.name}`, c.place.name, ground(app, c.place), 60), kind: 'star' });
    return all.filter((l) => front(addScaled(f.eye, l.dir!, 1)));
  },
  tick(app, f) {
    if (view === 'walk') { // Those close to the Sun would sit on top of it.
      const me = here(app).at; app.engine.marks.marks = [...stops(app).filter((s) => s.id !== 'sun' && s.id !== stop && (me === 0 || s.at > me * 0.3)).map((s) => at(s.at)), ...(stop === 'earth' ? [at(me - 0.031, 0.004, 0.0115)] : [])].map((pos) => ({ pos, color: '#8fc7ff', px: 12, ring: true, alpha: 0.7 })); return; }
    if (where !== app.location.name) { over = 'city'; app.refreshView(); }
    const e = position('earth', app.engine.clock.ms);
    const seen = (p: Vec3) => { const n = sub(p, e), c = sub(f.eye, p); return n[0] * c[0] + n[1] * c[1] + n[2] * c[2] > 0; };
    app.engine.marks.marks = [
      { pos: ground(app, app.location), color: '#ffd98a', px: 26 },
      ...NEIGHBOURS.filter((n) => n.id !== 'vega').map((n) => ({ pos: ground(app, travel(app.location, n.ra, n.ly * LY_MODEL_KM)), color: n.ly <= years + 0.05 ? '#ffd98a' : '#ff9a7a', px: 17 })),
      ...CITIES.filter((c) => c !== app.location && !/Pole/.test(c.name)).map((c) => ({ pos: ground(app, c), color: '#ffffff', px: 7 })),
    ].filter((m) => seen(m.pos));
  },
};
