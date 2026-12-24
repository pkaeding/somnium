import { BABYLON, dayThen, daysInYear, drawn, drawnNoon, EVIDENCE, hoursOff, LEAPS, moonKm, noonToNoon, OLDEST, sunUp, TURNERS, type Turner } from '../core/daylength';
import type { Spin } from '../core/ephemeris';
import { surfaceNormal } from '../core/observer';
import { kmToAu } from '../core/units';
import { addScaled, cross, dot, norm, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { drawReadings } from '../ui/readings';
import type { SceneDef } from './types';

const UP: Vec3 = [0, 1, 0];
const ORBIT = 4;
/** Earth radii to the Moon in the drawing, for today's distance. */
const MOON_DRAWN = 3.6;
let who: Turner = TURNERS[0]!;
/** Share of the way from noon to noon. */
let along = 0;
let ago = 1400;
let playing = true;
/** Turns since the start, for the lengthening day. */
let turned = 0;
let last = 0;
let old = '';
/** The view on show. A shared link has none of its own, so remember the last. */
let view = 'past';

/** Angles run the way the planets go, seen from the north. */
const at = (a: number, r = 1): Vec3 => [Math.cos(a) * r, 0, -Math.sin(a) * r];
const spinTo = (a: number): Spin => ({ pole: UP, prime: at(a) });
const now = () => along * drawnNoon(who);
const place = () => at(drawn(who, now()).along, ORBIT);
const words = (days: number) => { const h = Math.abs(days) * 24; if (h > 72) return `${(h / 24).toFixed(0)} Earth days`; const m = Math.round(h * 60); return `${Math.floor(m / 60)} hours ${m % 60} minutes`; };
const hm = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
const age = (v: number) => (v < 1 ? 'today' : v < 1000 ? `${v.toFixed(0)} million years ago` : `${(v / 1000).toFixed(2)} billion years ago`);

/** Babylon, at a quarter to nine in the morning. Local hours before noon become degrees. */
const MORNING = (12 - 8.75) * 15 * Math.PI / 180;
const babylonSpin = (): Spin => spinTo(MORNING * -1 - (BABYLON.lon * Math.PI) / 180);
const spot = (lon: number): Vec3 => surfaceNormal(babylonSpin(), BABYLON.lat, lon);

function balls(app: App): void {
  const s = app.engine.stage;
  if (view === 'turn') {
    const p = place(), d = drawn(who, now());
    s.balls = [{ id: 'sun', pos: [0, 0, 0], r: 1.1, spin: spinTo(0), sun: [0, 9, 0] }, { id: who.id, pos: p, r: 0.8, spin: spinTo(d.marker), sun: [0, 0, 0], ambient: 0.09 }];
  } else if (view === 'past') {
    const m = moonKm(dayThen(ago)) / 384400;
    s.balls = [{ id: 'earth', pos: [0, 0, 0], r: 1, spin: spinTo(turned * 2 * Math.PI * (24 / dayThen(ago))), sun: [-60, 25, 40], ambient: 0.3 }, { id: 'moon', pos: at(0, MOON_DRAWN * m), r: 0.273, spin: spinTo(Math.PI), sun: [-60, 25, 40], ambient: 0.3 }];
  } else s.balls = [{ id: 'earth', pos: [0, 0, 0], r: 1, spin: babylonSpin(), sun: [100, 8, 0], ambient: 0.14 }];
}
function chart(app: App): void {
  if (view === 'turn') { app.chart(null); return; }
  if (view === 'past') {
    app.chart({ title: 'Hours in a day, read from the rocks', alt: 'Day length against time: about 17 hours 2.5 billion years ago, 24 today, with five dated measurements', height: 190, lift: true, draw: (c) => drawReadings(c, {
      from: -OLDEST, to: 0, low: 16, high: 24.6, points: EVIDENCE.map((e): [number, number] => [-e.ago, e.hours]), error: 0.3, curve: (x) => dayThen(-x), cursor: -ago, ticks: [-2400, -1600, -800, 0], tick: (t) => (t ? `${(-t / 1000).toFixed(1)} billion years ago` : 'today').replace(' years ago', ''), top: '24 hours', bottom: '16 hours' }) });
    return;
  }
  const points = LEAPS.map(([y, m], i): [number, number] => [y + m / 12, i + 1]);
  app.chart({ title: 'Extra seconds added to our clocks', alt: 'A staircase of 27 leap seconds from 1972 to 2016, steep at first, then flat', height: 170, lift: true, draw: (c) => drawReadings(c, {
    from: 1970, to: 2028, low: 0, high: 30, points, error: 0, curve: (x) => LEAPS.filter(([y, m]) => y + m / 12 <= x).length, cursor: 2026.9, ticks: [1980, 1990, 2000, 2010, 2020], tick: (t) => String(t), top: '30 seconds', bottom: '0' }) });
}
function go(app: App, id: string, dist: number, yaw: number, pitch: number, instant: boolean): void {
  view = id;
  const u = kmToAu(STAGE_KM);
  app.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, deepSky: false, enlarge: 1, only: [] });
  app.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: u * 1.5 }, dist: u * dist * (app.engine.width < app.engine.height ? 1.7 : 1), yaw, pitch, fov: 40 }, instant);
  balls(app);
  chart(app);
}

export const dayLength: SceneDef = {
  id: 'day-length', q: null, title: 'The lengthening day', question: 'Has a day always been 24 hours?',
  answer: [
    'No. The Moon is slowly braking Earth. When the last dinosaurs lived a day was half an hour shorter, and two and a half billion years ago it lasted about 17 hours.',
    'The Moon raises tides in the sea. Earth turns faster than the Moon goes round, so it drags the bulge of water a little ahead. The Moon pulls back on that bulge, which slows Earth, and the bulge pulls the Moon forward, which lifts it outward by about 4 cm a year.',
    'We can count the old days. Some corals and shells add a fine layer each day and a thicker band each year, so their fossils show how many days a year had.',
    'Even a day is not quite one turn. Earth spins once in 23 hours 56 minutes, which is a sidereal day, but by then it has moved on round the Sun and has to turn four minutes more to bring noon back.',
  ],
  setup(app) {
    who = TURNERS[0]!; along = 0; ago = 1400; playing = true; turned = 0; old = '';
    app.rate(0);
    const l = app.engine.lines, on = (id: string, pts: () => Vec3[]) => () => (view === id ? pts().map(onStage) : []);
    const ring = (r: number, n = 128) => Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 * Math.PI, r));
    l.set('day-orbit', { space: 'world', color: '#8fa3c8', width: 1.5, alpha: 0.5, pts: on('turn', () => ring(ORBIT)) });
    l.set('day-star', { space: 'world', color: '#8fc7ff', width: 2, alpha: 0.8, dashes: 9, pts: on('turn', () => { const p = place(); return [addScaled(p, at(Math.PI), 0.9), addScaled(p, at(Math.PI), 2.1)]; }) });
    l.set('day-sun', { space: 'world', color: '#f0c15a', width: 2, alpha: 0.8, dashes: 9, pts: on('turn', () => { const p = norm(place()); return [scale(p, ORBIT - 0.9), scale(p, 1.3)]; }) });
    l.set('day-flag', { space: 'world', color: '#ff7a5c', width: 5, alpha: 1, pts: on('turn', () => { const p = place(), m = at(drawn(who, now()).marker); return [addScaled(p, m, 0.8), addScaled(p, m, 1.5)]; }) });
    // The bulge leads the Moon. Height and lead are drawn far too big.
    l.set('day-sea', { space: 'world', color: '#59b4ff', width: 4, alpha: 1, pts: on('past', () => Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * 2 * Math.PI; return at(a, 1.3 + 0.2 * Math.cos(2 * (a - 0.35))); })) });
    const pull = (a: number, to: Vec3, len: number) => { const from = at(a, 1.55), d = norm(sub(to, from)), tip = addScaled(from, d, len), side = cross(UP, d); return [from, tip, addScaled(addScaled(tip, d, -0.16), side, 0.09), tip, addScaled(addScaled(tip, d, -0.16), side, -0.09)]; };
    l.set('day-brake', { space: 'world', color: '#f0c15a', width: 3, alpha: 1, pts: on('past', () => pull(0.35, at(0, 4), 1)) });
    l.set('day-then', { space: 'world', color: '#ff7a5c', width: 4, alpha: 1, pts: on('past', () => { const a = turned * 2 * Math.PI * (24 / dayThen(ago)); return [at(a, 1), at(a, 1.95)]; }) });
    l.set('day-today', { space: 'world', color: '#cfd6e6', width: 3, alpha: 0.8, dashes: 7, pts: on('past', () => { const a = turned * 2 * Math.PI; return [at(a, 1), at(a, 1.95)]; }) });
    l.set('day-shift', { space: 'world', color: '#f0c15a', width: 3, alpha: 1, dashes: 24, pts: on('babylon', () => Array.from({ length: 41 }, (_, i) => scale(spot(BABYLON.lon - (i / 40) * BABYLON.west), 1.015))) });
  },
  views: [
    { id: 'past', label: 'Days long ago', go: (a, i) => go(a, 'past', 18, -Math.PI / 2, 1.25, i) },
    { id: 'turn', label: 'A turn is not a day', go: (a, i) => go(a, 'turn', 25, -Math.PI / 2, 1.1, i) },
    { id: 'babylon', label: 'The clue from Babylon', go: (a, i) => { const m = norm(spot(BABYLON.lon - BABYLON.west * 0.45)); go(a, 'babylon', 4.6, Math.atan2(-m[2], m[0]), Math.asin(m[1]) * 0.8, i); } },
  ],
  perView: true,
  controls: () => (view === 'turn' ? [
    { type: 'choice', id: 'who', label: 'Planet', options: TURNERS.map((t) => ({ value: t.id, label: t.name })), get: () => who.id, set: (v) => { who = TURNERS.find((t) => t.id === v)!; along = 0; } },
    { type: 'slider', id: 'along', label: 'Time', min: 0, max: 1, step: 0.002, get: () => along, set: (v) => { along = v; playing = false; }, format: () => { const s = sunUp(who, now()); return s > 0.97 ? 'noon at the marker' : s < -0.97 ? 'midnight at the marker' : s > 0 ? 'daytime at the marker' : 'night at the marker'; } },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'one-turn', label: 'One turn, against the stars', value: () => `${words(who.turn)}${who.turn < 0 ? ', turning backwards' : ''}` },
    { type: 'readout', id: 'one-day', label: 'One day, noon to noon', value: () => words(noonToNoon(who)) },
    { type: 'readout', id: 'one-year', label: 'One year', value: () => (who.year < 1000 ? `${who.year.toFixed(0)} Earth days${noonToNoon(who) > who.year ? '. The day is longer than the year' : ''}` : `${(who.year / 365.25).toFixed(1)} Earth years`) },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Sizes and distances are not to scale. ${who.far > 1 ? `The planet is moved along its orbit ${who.far} times too far, or the difference would be too small to see` : 'The turning and the going round are in true proportion'}` },
  ] : view === 'past' ? [
    { type: 'slider', id: 'ago', label: 'When', min: 0, max: OLDEST, step: 10, get: () => ago, set: (v) => { ago = v; }, format: age },
    { type: 'buttons', id: 'jump', label: '', actions: [{ id: 'dino', label: 'The last dinosaurs', run: () => { ago = 66; } }, { id: 'coral', label: 'Early corals', run: () => { ago = 380; } }, { id: 'now', label: 'Today', run: () => { ago = 0; } }] },
    { type: 'readout', id: 'day', label: 'One day lasted', value: () => hm(dayThen(ago)) },
    { type: 'readout', id: 'year', label: 'Days in a year', value: () => `${daysInYear(dayThen(ago)).toFixed(0)}. The year itself has hardly changed` },
    { type: 'readout', id: 'moon', label: 'The Moon', value: () => { const k = moonKm(dayThen(ago)); return ago < 1 ? '384,400 km away' : `About ${(Math.round(k / 1000) * 1000).toLocaleString('en-US')} km away, and ${((384400 / k - 1) * 100).toFixed(0)}% wider in the sky than now`; } },
    { type: 'readout', id: 'how', label: 'How we know', value: () => { const e = EVIDENCE.slice(1).reduce((b, q) => (Math.abs(q.ago - ago) < Math.abs(b.ago - ago) ? q : b)); return `Nearest measurement, ${age(e.ago)}: ${e.what}`; } },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The two hands keep true time against each other. The bulge is drawn far too tall and too far ahead, and the Moon about 17 times too close. The land is today’s. The line joins five measurements, and what happened between them is still argued over: one study finds the day stuck near 19 hours for a billion years' },
  ] : [
    { type: 'readout', id: 'story', label: '15 April, 136 BC', value: () => 'In the middle of the morning the Sun went dark over Babylon, and someone wrote it down on clay. Work the sky backward with days as long as ours, and that shadow misses the city: it falls over the western Mediterranean instead' },
    { type: 'readout', id: 'shift', label: 'The gap', value: () => `About ${(Math.round(BABYLON.west / 10) * 10)} degrees, or ${hoursOff(BABYLON.west).toFixed(1)} hours of turning, built up since then` },
    { type: 'readout', id: 'tiny', label: 'From how little', value: () => 'Each century makes the day longer by less than two thousandths of a second. But every slightly long day adds to the one before, for 789,000 days' },
    { type: 'readout', id: 'leap', label: 'Leap seconds', value: () => 'Earth and our best clocks drift apart, so 27 single seconds were added between 1972 and 2016. Then Earth sped up a little, for reasons deep inside it, and none has been needed since. The world’s timekeepers have agreed to stop: from 20 May 2027 the gap will be left to grow' },
  ]),
  labels(app, f): Label[] {
    if (app.engine.travelling) return [];
    const lab = (key: string, text: string, p: Vec3, offset: number, priority: number): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority, offset });
    if (view === 'turn') { const p = place(); return [lab('day-planet', who.name, [p[0], 0, p[2] + 0.8], 12, 95), lab('day-to-star', 'To a star', [p[0] - 1.7, 0, p[2] - 0.65], 0, 94), lab('day-sun', 'Sun', [0, 0, 1.1], 12, 93)]; }
    if (view === 'past') { const m = moonKm(dayThen(ago)) / 384400, a = turned * 2 * Math.PI; return [lab('day-moon', 'Moon', at(0, MOON_DRAWN * m), 14, 95), lab('day-a', 'Then', at(a * (24 / dayThen(ago)), 2.1), 0, 94), ...(ago > 1 ? [lab('day-b', 'Today', at(a, 2.1), 0, 93)] : [])]; }
    const seen = (lon: number) => dot(sub(f.eye, onStage(spot(lon))), spot(lon)) > 0;
    return [...(seen(BABYLON.lon) ? [lab('day-babylon', 'Babylon, where it was seen', spot(BABYLON.lon), 10, 95)] : []), ...(seen(BABYLON.lon - BABYLON.west) ? [lab('day-steady', 'If Earth never slowed', spot(BABYLON.lon - BABYLON.west), 10, 94)] : [])];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing) { along = (along + dt / 14) % 1; turned = (turned + dt / 9) % 1000; }
    balls(app);
    const e = app.engine;
    e.marks.marks = view === 'babylon' ? [{ pos: onStage(scale(spot(BABYLON.lon), 1.015)), color: '#ff7a5c', px: 12 }, { pos: onStage(scale(spot(BABYLON.lon - BABYLON.west), 1.015)), color: '#f0c15a', px: 12, ring: true }] : [];
    const key = `${view}|${view === 'past' ? ago : ''}`;
    if (key !== old) { old = key; chart(app); }
  },
};
