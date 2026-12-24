import { position, spin, type Spin } from '../core/ephemeris';
import {
  dayLength, formatYear, fromEarth, lastNewMoon, marsStations, moonPhase, nextOpposition, noonSunHeight, PHASES, polePointing, repole,
  seasonDates, starsAtLightAge, sunDeclination, tiltSpin, zodiacSpeed, type LightMatch,
} from '../core/motion';
import { reflectedMag } from '../core/photometry';
import { nextMoonPhase } from '../core/search';
import { apparentMag, starDistPc, starPos } from '../core/stars';
import { AU_PER_LY, AU_PER_PC, DEG, formatDistance, formatLightTime, kmToAu, LY_PER_PC } from '../core/units';
import { add, addScaled, angle, cross, dist, dot, len, norm, perpendicular, scale, sub, type Vec3 } from '../core/vec';
import { skyView, type View } from '../core/view';
import { BODY, type BodyId } from '../data/bodies';
import { shownRadius } from '../render/bodies';
import type { Frame } from '../render/frame';
import type { Label } from '../render/labels';
import { arrow, circle, skyCircle } from '../render/lines';
import type { App } from '../ui/app';
import { gal } from './galaxy';
import { dayOfYear, setDay } from './sky';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const NORTH: Vec3 = [0, 1, 0];
const [AMBER, BLUE, PALE, RED] = ['#f0c15a', '#6f9bff', '#cfd6e6', '#ff7d5c'];
const drawn = (f: Frame, id: BodyId) => kmToAu(shownRadius(BODY[id], f.options.enlarge)) * (id === 'moon' ? f.options.moonScale : 1);
const shortDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
/** Sky seen from Earth with nothing in the way: no ground, no daylight. */
const clearSky = { ground: false, atmosphere: false, orbits: false, enlarge: 1 } as const;
/** When days fly past, show Earth once a day at the same hour instead of a strobing blur. */
const steady = (app: App, ms: number) => (app.engine.clock.rate > 20000 ? Math.round((ms - app.today) / DAY) * DAY + app.today : ms);

// ---- Moon phases ----

const phaseInset = (app: App) => ({
  title: 'The Moon from Earth',
  // Standing at a pole keeps the picture the same way up as the Moon goes round.
  view: { mode: 'surface', site: { kind: 'body', body: 'earth', lat: app.location.lat >= 0 ? 89.9 : -89.9, lon: 0, spinAt: app.today }, az: 0, alt: 0, fov: 0.75, track: 'moon' } as const,
  options: { ...clearSky, galaxy: false, shadows: false },
});
/** Directions in the plane of Earth's orbit: toward the Sun, and a quarter turn on the way the Moon goes. */
const sunAxes = (f: Frame): [Vec3, Vec3] => { const x = norm(scale(f.pos.get('earth')!, -1)); return [x, cross(NORTH, x)]; };
const moonGap = (f: Frame) => dist(f.pos.get('moon')!, f.pos.get('earth')!);

export const moonPhases: SceneDef = {
  id: 'moon-phases', q: null, title: 'Moon phases', question: 'Why does the Moon change shape?',
  answer: [
    'It doesn\'t: half of it is always sunlit. As it circles us each month, we see that bright half from different sides. At new moon the lit half faces away from us, at full moon it faces us, and at the quarters we see it side-on.',
    'The pale line across the Moon divides the half that faces Earth from the half that faces away. Your phase is however much of the near half is bright. While it grows, the Moon is waxing, and while it shrinks, waning. Less than half is a crescent, and more than half is gibbous.',
    'It is not Earth\'s shadow. That always points directly away from the Sun, so it can only touch the Moon when the Moon is full, and it usually misses even then. Choose “Where Earth\'s shadow is” to see how far away from it a half moon sits.',
  ],
  setup(app) {
    app.time(lastNewMoon(app.today) + 5 * DAY);
    app.rate((DAY / 1000) * 1);
    const e = app.engine;
    e.spinOverride.set('earth', (ms) => spin('earth', steady(app, ms)));
    const above = (f: Frame) => app.viewId === 'above' && f.view.mode === 'orbit';
    e.lines.set('sight', { space: 'world', color: PALE, alpha: 0.45, dashes: 14, pts: (f) => {
      if (!above(f)) return [];
      const [a, b] = [f.pos.get('earth')!, f.pos.get('moon')!];
      const d = norm(sub(b, a));
      return [addScaled(a, d, drawn(f, 'earth')), addScaled(b, d, -drawn(f, 'moon'))];
    } });
    e.lines.set('half', { space: 'world', color: PALE, alpha: 0.95, width: 2.5, pts: (f) => {
      if (!above(f)) return [];
      const m = f.pos.get('moon')!;
      const r = drawn(f, 'moon');
      // Overshoots the globe a little so it reads as a cut across it, not a marking on it.
      const side = norm(cross(NORTH, sub(m, f.pos.get('earth')!)));
      const top = addScaled(m, NORTH, r * 1.05);
      return [addScaled(top, side, -r * 1.5), addScaled(top, side, r * 1.5)];
    } });
    for (const i of [-2, -1, 1, 2]) e.lines.set(`ray${i}`, { space: 'world', color: AMBER, alpha: 0.75, trail: true, pts: (f) => {
      if (!above(f)) return [];
      const [x, y] = sunAxes(f);
      const g = moonGap(f);
      const from = addScaled(addScaled(f.pos.get('earth')!, x, g * 1.42), y, i * g * 0.36);
      return arrow(from, addScaled(from, x, -g * 0.2), NORTH, g * 0.04);
    } });
  },
  views: [
    { id: 'above', label: 'From above', go: (a, i) => {
      a.options({ enlarge: 30, moonScale: 4, orbits: true, only: ['sun', 'earth', 'moon'], shadows: false });
      a.inset(phaseInset(a));
      a.go(orbitView('earth', 0.071, -90, 88, { lockSun: true }), i);
    } },
    { id: 'sky', label: 'The Moon from Earth', go: (a, i) => { a.inset(null); a.options({ ...clearSky, moonScale: 1, shadows: false, only: ['sun', 'moon'] }); a.go({ ...phaseInset(a).view, fov: 1.1 }, i); } },
    { id: 'shadow', label: "Where Earth's shadow is", go: (a, i) => {
      a.options({ enlarge: 1, moonScale: 1, orbits: true, only: ['sun', 'earth', 'moon'], shadows: true });
      a.engine.shadows.caster = 'earth';
      a.inset(phaseInset(a));
      a.go(orbitView('earth', 0.0078, -90, 32, { lockSun: true }), i);
    } },
  ],
  controls: (app) => {
    const age = () => (app.engine.clock.ms - lastNewMoon(app.engine.clock.ms)) / DAY;
    // The Moon speeds up and slows down along its orbit, so look the moment up instead of dividing the month by four.
    const to = (elongation: number) => () => { const start = lastNewMoon(app.engine.clock.ms) + 60000; app.time(elongation ? nextMoonPhase(start, elongation) : start); app.rate(0); };
    return [
      { type: 'slider', id: 'age', label: 'Days since new moon', min: 0, max: 29.5, step: 0.1, get: age,
        // Measure from mid-month so the ends of the slider cannot slip into the month next door.
        set: (v) => { const start = lastNewMoon(app.engine.clock.ms); app.time(start + Math.max(0.01, v) * DAY); app.rate(0); }, format: (v) => v.toFixed(1) },
      { type: 'buttons', id: 'jump', label: '', actions: [
        { id: 'new', label: 'New', run: to(0) }, { id: 'first', label: 'First quarter', run: to(90) }, { id: 'full', label: 'Full', run: to(180) }, { id: 'last', label: 'Last quarter', run: to(270) },
      ] },
      { type: 'readout', id: 'phase', label: 'Phase', value: () => { const p = moonPhase(app.engine.clock.ms); return `${p.name}, ${(p.lit * 100).toFixed(0)}% lit`; } },
      { type: 'readout', id: 'high', label: 'Highest in the sky at about', value: () => clockHour(12 + moonPhase(app.engine.clock.ms).elongation / 15) },
    ];
  },
  tick(app) { if (app.engine.inset) app.inset(phaseInset(app)); },
  labels: (app, f) => {
    if (f.view.mode !== 'orbit') return [];
    const [x, y] = sunAxes(f);
    const [e, g] = [f.pos.get('earth')!, moonGap(f)];
    const at = (a: number, r: number) => sub(addScaled(addScaled(e, x, g * r * Math.cos(a * DEG)), y, g * r * Math.sin(a * DEG)), f.eye);
    if (app.viewId === 'shadow') return [{ key: 'shadow', text: "Earth's shadow", dir: at(180, 0.72), kind: 'place', priority: 97, offset: 10 }];
    if (app.viewId !== 'above') return [];
    return [
      ...PHASES.map((text, i): Label => ({ key: `ph-${i}`, text, dir: at(i * 45, 1.2), kind: i % 2 ? 'line' : 'place', priority: 96, offset: -8 })),
      { key: 'rays', text: 'sunlight', dir: at(10, 1.2), kind: 'place', priority: 97, offset: 6 },
    ];
  },
};
const clockHour = (h: number): string => { const x = Math.round(h) % 24; return x === 0 ? 'midnight' : x === 12 ? 'noon' : x < 12 ? `${x} am` : `${x - 12} pm`; };

// ---- seasons ----

const REAL_TILT = 23.4;
let tilt = REAL_TILT;
const tilted = (s: Spin): Spin => (tilt === REAL_TILT ? s : tiltSpin(s, tilt));
const globeSpin = (ms: number) => tilted(spin('earth', ms));
/** Hours and minutes; the two extremes in words. */
export const formatDay = (h: number): string => {
  if (h >= 24) return '24 hours: the Sun never sets';
  if (h <= 0) return 'none: the Sun never rises';
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
const seasonCache = new Map<number, { name: string; ms: number }[]>();
const seasonsOf = (ms: number) => { const y = new Date(ms).getUTCFullYear(); if (!seasonCache.has(y)) seasonCache.set(y, seasonDates(y)); return seasonCache.get(y)!; };

export const seasons: SceneDef = {
  id: 'seasons', q: null, title: 'The seasons', question: 'Why do we have seasons?',
  answer: [
    'Because Earth leans. Its axis is tilted 23.4 degrees and points the same way all year, toward Polaris. So in June the northern half leans toward the Sun, and in December it leans away. The southern half gets the opposite season. The longest and shortest days are the solstices, and the two even ones between are the equinoxes.',
    'Leaning toward the Sun does two things: days get longer, and the midday Sun climbs higher, so its light is less spread out over the ground. In the close-up, compare the amber daytime part of your city\'s daily circle with the blue night part.',
    'It is not about distance. Earth is closest to the Sun in early January, in the middle of the northern winter. Set the tilt to zero and the seasons vanish.',
  ],
  setup(app) {
    tilt = REAL_TILT;
    app.rate((DAY / 1000) * 5);
    const e = app.engine;
    e.spinOverride.set('earth', (ms) => globeSpin(steady(app, ms)));
    const close = () => app.viewId === 'close';
    e.lines.set('axis', { space: 'world', color: AMBER, width: 3, alpha: 1, pts: (f) => {
      const [p, r, s] = [f.pos.get('earth')!, drawn(f, 'earth') * (close() ? 1.45 : 2.2), f.spin.get('earth')!];
      return [addScaled(p, s.pole, -r), addScaled(p, s.pole, r)];
    } });
    e.lines.set('equator', { space: 'world', color: PALE, alpha: 0.6, width: 1.5, pts: (f) => circle(f.pos.get('earth')!, f.spin.get('earth')!.pole, drawn(f, 'earth') * 1.004) });
    // The city's circle of latitude, split where the Sun rises and sets.
    for (const day of [true, false]) e.lines.set(day ? 'day' : 'night', { space: 'world', color: day ? AMBER : BLUE, width: 3.5, alpha: 1, pts: (f) => {
      if (!close()) return [];
      const { centre, radius, noon, pole, half } = parallel(app, f);
      const [from, to] = day ? [-half, half] : [half, 2 * Math.PI - half];
      return to - from < 1e-6 ? [] : circle(centre, pole, radius, { from, to, start: noon });
    } });
    for (let i = -2; i <= 2; i++) e.lines.set(`ray${i}`, { space: 'world', color: AMBER, alpha: 0.6, trail: true, pts: (f) => {
      if (!close()) return [];
      const [x] = sunAxes(f);
      const r = drawn(f, 'earth');
      const from = addScaled(addScaled(f.pos.get('earth')!, x, r * 1.95), NORTH, i * r * 0.42);
      return arrow(from, addScaled(from, x, -r * 0.6), sunAxes(f)[1], r * 0.09);
    } });
    // Where Earth is at the four turning points, leaning the same way at each.
    for (let k = 0; k < 4; k++) {
      const ghost = (g: (at: Vec3, pole: Vec3, r: number, f: Frame) => Vec3[]) => (f: Frame): Vec3[] => {
        if (close()) return [];
        const ms = seasonsOf(f.ms)[k]!.ms;
        const at = position('earth', ms);
        const r = drawn(f, 'earth');
        return dist(at, f.pos.get('earth')!) < r * 2.2 ? [] : g(at, globeSpin(ms).pole, r, f);
      };
      e.lines.set(`ghost-axis${k}`, { space: 'world', color: AMBER, alpha: 0.65, pts: ghost((at, pole, r) => [addScaled(at, pole, -r * 2.2), addScaled(at, pole, r * 2.2)]) });
      e.lines.set(`ghost-disc${k}`, { space: 'world', color: BLUE, alpha: 0.7, width: 1.5, pts: ghost((at, _p, r, f) => circle(at, norm(sub(f.eye, at)), r)) });
      e.lines.set(`ghost-eq${k}`, { space: 'world', color: PALE, alpha: 0.4, width: 1.5, pts: ghost((at, pole, r) => circle(at, pole, r)) });
    }
  },
  views: [
    { id: 'year', label: 'The whole orbit', go: (a, i) => { a.options({ enlarge: 1800, only: ['sun', 'earth'], orbits: true }); a.go(orbitView('sun', 3.1, 0, 28), i); } },
    { id: 'close', label: 'Close up, side-on', go: (a, i) => { a.options({ enlarge: 1, only: ['sun', 'earth'], orbits: false }); a.go(orbitView('earth', kmToAu(36000), -90, 3, { lockSun: true }), i); } },
  ],
  controls: (app) => {
    const now = () => app.engine.clock.ms;
    const decl = () => sunDeclination(now(), globeSpin(now()).pole);
    const turn = (k: number) => () => { app.time(seasonsOf(now())[k]!.ms); app.rate(0); };
    return [
      { type: 'slider', id: 'day', label: 'Time of year', min: 0, max: 364, step: 1, get: () => dayOfYear(now()), set: (v) => { setDay(app, v, 12); app.rate(0); }, format: () => shortDate(now()) },
      { type: 'buttons', id: 'jump', label: '', actions: [{ id: 'mar', label: 'March', run: turn(0) }, { id: 'jun', label: 'June', run: turn(1) }, { id: 'sep', label: 'September', run: turn(2) }, { id: 'dec', label: 'December', run: turn(3) }] },
      { type: 'slider', id: 'tilt', label: 'What if Earth leaned by', min: 0, max: 90, step: 0.1, get: () => tilt,
        // A coarse slider would never land on the real value again, so make it sticky.
        set: (v) => { tilt = Math.abs(v - REAL_TILT) < 1 ? REAL_TILT : v; app.resetEphemeris(); }, format: () => (tilt === REAL_TILT ? '23.4° (real)' : `${tilt.toFixed(0)}° (not real)`) },
      { type: 'buttons', id: 'real', label: '', actions: [{ id: 'reset', label: 'Back to the real tilt', run: () => { tilt = REAL_TILT; app.resetEphemeris(); } }] },
      { type: 'readout', id: 'length', label: 'Daylight', value: () => `${app.location.name}: ${formatDay(dayLength(app.location.lat, decl()))}` },
      { type: 'readout', id: 'noon', label: 'Midday Sun', value: () => { const h = noonSunHeight(app.location.lat, decl()); return h < 0 ? 'below the horizon' : `${h.toFixed(0)}° above the horizon`; } },
      { type: 'readout', id: 'dist', label: 'Distance to the Sun', value: () => formatDistanceMkm(len(position('earth', now()))) },
    ];
  },
  labels: (app, f) => {
    const [p, r] = [f.pos.get('earth')!, drawn(f, 'earth')];
    const pole = f.spin.get('earth')!.pole;
    if (app.viewId === 'close') {
      const { centre, radius, noon, pole: q } = parallel(app, f);
      const west = cross(q, noon);
      const side = dot(west, sub(f.eye, centre)) > 0 ? 1 : -1;
      return [
        { key: 'axis', text: 'north pole', dir: sub(addScaled(p, pole, r * 1.5), f.eye), kind: 'place', priority: 97, offset: -18 },
        { key: 'city', text: app.location.name, dir: sub(addScaled(centre, west, radius * side), f.eye), kind: 'place', priority: 98, offset: 6 },
        { key: 'rays', text: 'sunlight', dir: sub(addScaled(p, sunAxes(f)[0], r * 1.7), f.eye), kind: 'place', priority: 96, offset: 6 },
      ];
    }
    return seasonsOf(f.ms).map(({ name, ms }, k) => {
      const at = position('earth', ms);
      // The far side of the orbit is close above the Sun on screen, so label that one on top.
      const far = dist(f.eye, at) > dist(f.eye, [0, 0, 0]) * 1.1;
      return { key: `s-${k}`, text: name, dir: sub(addScaled(at, NORTH, far ? r * 2.3 : -r * 2.3), f.eye), kind: 'place', priority: 97, offset: far ? -20 : 4 };
    });
  },
};
const formatDistanceMkm = (au: number) => `${(au * 149.5978707).toFixed(1)} million km`;
/** The circle a city is carried round in a day. `half` is the angle from noon to sunset. */
function parallel(app: App, f: Frame) {
  const pole = f.spin.get('earth')!.pole;
  const sun = norm(scale(f.pos.get('earth')!, -1));
  const flat = addScaled(sun, pole, -dot(sun, pole));
  const noon = len(flat) > 1e-6 ? norm(flat) : perpendicular(pole);
  const lat = app.location.lat * DEG;
  const r = drawn(f, 'earth') * 1.006;
  const half = (dayLength(app.location.lat, Math.asin(dot(sun, pole)) / DEG, 0) / 24) * Math.PI;
  return { centre: addScaled(f.pos.get('earth')!, pole, r * Math.sin(lat)), radius: r * Math.cos(lat), noon, pole, half };
}

// ---- retrograde ----

const SPAN = 120;
const loop = { opposition: 0, start: 0, end: 0, path: [] as { ms: number; dir: Vec3 }[] };
function setOpposition(ms: number): void {
  loop.opposition = ms;
  Object.assign(loop, marsStations(ms));
  loop.path = Array.from({ length: SPAN + 1 }, (_, i) => { const t = ms + (i * 2 - SPAN) * DAY; return { ms: t, dir: norm(fromEarth('mars', t)) }; });
}
/** The stretch of the path between two dates, with exact ends. */
const pathBetween = (from: number, to: number): Vec3[] => (to <= from ? [] : [
  norm(fromEarth('mars', from)), ...loop.path.filter((p) => p.ms > from && p.ms < to).map((p) => p.dir), norm(fromEarth('mars', to)),
]);
const loopView = (app: App, fov: number): View => skyView(app.today, norm(loop.path.reduce<Vec3>((s, p) => add(s, p.dir), [0, 0, 0])), NORTH, fov);
const between = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export const retrograde: SceneDef = {
  id: 'retrograde', q: null, title: 'Planets going backwards', question: 'Why do planets sometimes go backwards?',
  answer: [
    'They don\'t; we overtake them. Mars drifts east against the stars for most of the time. But Earth is on a shorter, faster inside track, and as we pass Mars it seems to slide back west for two or three months. This is called retrograde motion. It is what a slower car seems to do against distant hills as you go by it.',
    '“From space” shows the line of sight from Earth to Mars every two weeks. Watch which way the far end swings: forwards, then back while we overtake, then forwards again.',
    'The overtaking happens at opposition, when Mars is opposite the Sun and closest to us, which is why it is also at its brightest then. The two orbits are not quite in the same plane, so the path is a loop or a zigzag and not a plain back-and-forth.',
  ],
  setup(app) {
    setOpposition(nextOpposition(app.today));
    app.time(loop.opposition - 100 * DAY);
    app.rate((DAY / 1000) * 5);
    const e = app.engine;
    const now = () => e.clock.ms;
    const [first, last] = [() => loop.opposition - SPAN * DAY, () => loop.opposition + SPAN * DAY];
    e.lines.set('path', { space: 'sky', color: PALE, alpha: 0.35, width: 1.5, dashes: 70, pts: () => loop.path.map((p) => p.dir) });
    for (const [key, color, a, b] of [['before', BLUE, first, () => loop.start], ['back', RED, () => loop.start, () => loop.end], ['after', BLUE, () => loop.end, last]] as const) {
      e.lines.set(key, { space: 'sky', color, alpha: 1, width: 3, pts: () => pathBetween(a(), Math.min(b(), now())) });
    }
    // Lines of sight every two weeks up to now, and the present one. The far end is what we see against the stars.
    const sight = (ms: number): Vec3[] => { const p = position('earth', ms); return [p, addScaled(p, norm(fromEarth('mars', ms)), 2.3)]; };
    for (let k = 0; k * 14 <= SPAN * 2; k++) {
      const at = () => first() + k * 14 * DAY;
      for (const back of [false, true]) e.lines.set(`sight${k}${back ? 'b' : ''}`, { space: 'world', color: back ? RED : BLUE, alpha: 0.55, width: 1.5, pts: () => (at() <= now() && (at() > loop.start && at() < loop.end) === back ? sight(at()) : []) });
    }
    e.lines.set('sight-now', { space: 'world', color: AMBER, alpha: 1, width: 2.5, pts: () => sight(now()) });
  },
  views: [
    { id: 'sky', label: 'In our sky', go: (a, i) => { a.inset(null); a.options({ ...clearSky, constellations: true, constellationNames: true, starNames: true, eclipticLine: true, only: ['sun', 'earth', 'mars'] }); a.go(loopView(a, 47), i); } },
    { id: 'space', label: 'From space', go: (a, i) => {
      a.options({ orbits: true, enlarge: 900, constellations: false, constellationNames: false, starNames: false, eclipticLine: false, only: ['sun', 'earth', 'mars'] });
      a.inset({ title: 'Mars in our sky', view: loopView(a, 36), options: { ...clearSky, constellations: true } });
      // Turned so that the lines of sight point up the screen.
      const p = position('earth', loop.opposition);
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'Between Earth and Mars', pos: scale(p, 1.05), min: 0.1 }, dist: 5, yaw: Math.atan2(-p[2], p[0]) + Math.PI, pitch: 72 * DEG, fov: 50 }, i);
    } },
  ],
  controls: (app) => {
    const now = () => app.engine.clock.ms;
    const jump = (ms: number) => () => {
      setOpposition(nextOpposition(loop.opposition + ms));
      app.time(loop.opposition - 100 * DAY);
      app.refreshView();
    };
    return [
      { type: 'slider', id: 'days', label: 'Days from closest pass', min: -SPAN, max: SPAN, step: 0.5, get: () => between((now() - loop.opposition) / DAY, -SPAN, SPAN), set: (v) => { app.time(loop.opposition + v * DAY); app.rate(0); }, format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)}` },
      { type: 'readout', id: 'way', label: 'Against the stars, Mars is moving', value: () => { const v = zodiacSpeed('mars', now()); return Math.abs(v) < 0.03 ? 'hardly at all: it is turning round' : v < 0 ? 'backwards (west)' : 'forwards (east)'; } },
      { type: 'readout', id: 'dates', label: 'Backwards between', value: () => `${shortDate(loop.start)} and ${app.formatDate(loop.end)}` },
      { type: 'readout', id: 'dist', label: 'Distance and brightness', value: () => { const [e, m] = [position('earth', now()), position('mars', now())]; return `${formatDistance(dist(e, m))}, magnitude ${reflectedMag(e, m, BODY.mars.radiusKm, BODY.mars.albedo).toFixed(1)}`; } },
      { type: 'buttons', id: 'step', label: 'Every loop is different', actions: [{ id: 'prev', label: 'Previous pass', run: jump(-900 * DAY) }, { id: 'next', label: 'Next pass', run: jump(30 * DAY) }] },
    ];
  },
  tick(app) {
    const gone = (app.engine.clock.ms - loop.opposition) / DAY;
    // Run the pass again when it ends, but leave the clock alone if someone set it elsewhere.
    if (app.engine.clock.playing && gone > SPAN && gone < SPAN + 15) app.time(loop.opposition - SPAN * DAY);
  },
  labels: (_app, f) => {
    if (f.view.mode !== 'surface') return [];
    const mark = (ms: number, key: string, text: string, offset: number): Label => ({ key, text, dir: norm(fromEarth('mars', ms)), kind: 'place', priority: 96, offset });
    return [mark(loop.start, 'turn1', `turns back, ${shortDate(loop.start)}`, -30), mark(loop.end, 'turn2', `turns forward, ${shortDate(loop.end)}`, -30), mark(loop.path[0]!.ms, 'p0', shortDate(loop.path[0]!.ms), 8), mark(loop.path.at(-1)!.ms, 'p1', shortDate(loop.path.at(-1)!.ms), 8)];
  },
};

// ---- pole star ----

const THIS_YEAR = 2000;
let running = false;
/** Moves the stars to a year; precession scenes also move the pole. The clock itself cannot go this far. */
const setYear = (app: App, year: number) => { app.engine.catalog.years = year - THIS_YEAR; app.resetEphemeris(); };
const yearOf = (app: App) => app.engine.catalog.years + THIS_YEAR;
const [FIRST_YEAR, LAST_YEAR] = [-9999, 15000];

/** The star people would steer by: the closest to the pole that is easy to see. */
export function poleStar(app: Pick<App, 'engine'>, year: number): { name: string; index: number; off: number } {
  const c = app.engine.catalog;
  const pole = polePointing(year);
  let best = { name: '', index: 0, off: 180 };
  for (const s of app.engine.meta.named) {
    if (!s.proper || apparentMag(c.absMag[s.index]!, starDistPc(c, s.index)) > 3.8) continue;
    const off = angle(starPos(c, s.index), pole) / DEG;
    if (off < best.off) best = { name: s.name, index: s.index, off };
  }
  return best;
}
const POLE_PATH = Array.from({ length: 201 }, (_, i) => polePointing(-10700 + i * 128.5));

export const poleStarScene: SceneDef = {
  id: 'pole-star', q: null, title: 'The changing pole star', question: 'Will Polaris always be the pole star?',
  answer: [
    'No. Earth\'s axis wobbles like a slowing top, once round in about 26,000 years, so the point the sky turns about creeps round a large circle. This is called precession. Polaris just happens to be close to it now, and will be closest around the year 2100.',
    'When the Egyptian pyramids were built the pole star was Thuban, in Draco. In about 11,500 years it will be brilliant Vega\'s turn, though it never comes closer than about 6 degrees, a dozen Moon widths. For much of the time in between there is no good pole star at all.',
    'The tilt stays about the same, so the seasons go on as before. It is the Sun and Moon pulling on Earth\'s bulging waist that turns the axis.',
  ],
  setup(app) {
    running = false;
    setYear(app, new Date(app.today).getUTCFullYear());
    app.rate(3600);
    const e = app.engine;
    e.spinOverride.set('earth', (ms) => repole(spin('earth', ms), polePointing(yearOf(app))));
    e.lines.set('path', { space: 'sky', color: AMBER, alpha: 0.7, pts: POLE_PATH });
    e.lines.set('pole', { space: 'sky', color: AMBER, alpha: 1, width: 3, pts: () => skyCircle(polePointing(yearOf(app)), 0.9, 40) });
    // The daily circles of nearby stars, all centred on the pole.
    for (const r of [5, 10, 15]) e.lines.set(`daily${r}`, { space: 'sky', color: PALE, alpha: 0.3, width: 1, dashes: r * 6, pts: () => skyCircle(polePointing(yearOf(app)), r) });
    const at = (f: Frame, k: number) => addScaled(f.pos.get('earth')!, f.spin.get('earth')!.pole, drawn(f, 'earth') * k);
    e.lines.set('axis', { space: 'world', color: AMBER, alpha: 1, width: 3, pts: (f) => [at(f, -1.9), at(f, 1.9)] });
    e.lines.set('cone', { space: 'world', color: AMBER, alpha: 0.6, pts: (f) => POLE_PATH.map((p) => addScaled(f.pos.get('earth')!, p, drawn(f, 'earth') * 1.9)) });
  },
  views: [
    { id: 'sky', label: 'The circle on the sky', go: (a, i) => { a.options({ ...clearSky, constellations: true, constellationNames: true, starNames: true, bodyNames: false }); a.go(skyView(a.today, NORTH, polePointing(2000), 68), i); } },
    { id: 'pole', label: 'Around the pole', go: (a, i) => { a.options({ ...clearSky, constellations: true, constellationNames: true, starNames: true, bodyNames: false }); a.go(skyView(a.today, polePointing(yearOf(a)), NORTH, 38), i); } },
    { id: 'space', label: 'The wobbling axis', go: (a, i) => { a.options({ orbits: false, enlarge: 1, only: ['sun', 'earth'], constellations: false, constellationNames: false, starNames: false, bodyNames: true }); a.go(orbitView('earth', kmToAu(42000), 70, 30, { lockSun: true }), i); } },
  ],
  controls: (app) => {
    const to = (y: number) => () => { running = false; setYear(app, y); follow(app); };
    return [
      { type: 'slider', id: 'year', label: 'Year', min: FIRST_YEAR, max: LAST_YEAR, step: 1, get: () => yearOf(app), set: (v) => to(v)(), format: () => formatYear(yearOf(app)) },
      { type: 'toggle', id: 'run', label: 'Run through the ages', get: () => running, set: (v) => { running = v; } },
      { type: 'buttons', id: 'jump', label: '', actions: [{ id: 'pyramids', label: 'Pyramids, 2600 BC', run: to(-2599) }, { id: 'now', label: 'Today', run: to(new Date(app.today).getUTCFullYear()) }, { id: 'vega', label: 'Vega, 13600', run: to(13600) }] },
      { type: 'readout', id: 'star', label: 'Nearest easy star to the pole', value: () => {
        const s = poleStar(app, yearOf(app));
        return `${s.name}, ${s.off.toFixed(1)}° away: ${s.off < 2 ? 'an excellent pole star' : s.off < 6.5 ? 'a fair pole star' : 'too far to be much use'}`;
      } },
    ];
  },
  tick(app, f) {
    if (!running) return;
    const y = yearOf(app) + f.dt * 1200;
    setYear(app, y > LAST_YEAR ? FIRST_YEAR : y);
    follow(app);
  },
  labels: (app, f) => {
    const pole = polePointing(yearOf(app));
    const c = app.engine.catalog;
    const names = new Set(['Polaris', 'Thuban', 'Vega', 'Kochab', 'Deneb', poleStar(app, yearOf(app)).name]);
    const stars = [...names].map((n): Label => ({ key: `s-${app.engine.starIndex(n)}`, text: n, dir: sub(starPos(c, app.engine.starIndex(n)), f.eyePc), kind: 'star', priority: 96, offset: 7 }));
    if (f.view.mode === 'orbit') return [...stars, { key: 'tip', text: `north pole, ${formatYear(yearOf(app))}`, dir: sub(addScaled(f.pos.get('earth')!, pole, drawn(f, 'earth') * 1.95), f.eye), kind: 'place', priority: 99, offset: -18 }];
    const ticks = [-8000, -4000, 0, 4000, 8000, 12000].filter((y) => Math.abs(y - yearOf(app)) > 900)
      .map((y): Label => ({ key: `y${y}`, text: y === 0 ? 'AD 1' : formatYear(y < 0 ? y + 1 : y), dir: polePointing(y), kind: 'line', priority: 94, offset: -8 }));
    return [...stars, ...ticks, { key: 'pole-now', text: `pole, ${formatYear(yearOf(app))}`, dir: pole, kind: 'place', priority: 99, offset: -26 }];
  },
};
/** In the close view, keep the pole in the middle as the years pass. */
function follow(app: App): void {
  if (app.viewId === 'pole') app.engine.view = { ...skyView(app.today, polePointing(yearOf(app)), NORTH, app.engine.view.fov) };
}

// ---- star drift ----

const DIPPER = ['Alkaid', 'Mizar', 'Alioth', 'Megrez', 'Phecda', 'Merak', 'Dubhe', 'Megrez'];
const DRIFT = 100000;
const MOVERS = ['Arcturus', 'Sirius', 'Rigil Kentaurus', 'Vega', 'Betelgeuse', 'Rigel'];
let mover = 'Arcturus';
let ghosts = true;
/** Where a star is on the sky some years from now, whatever the slider says. */
const dirAt = (app: App, index: number, years: number): Vec3 => norm(starPos(app.engine.catalog, index, years));
const celestialNorth = polePointing(2000);
const starField = (app: App, i: boolean, dir: Vec3, fov: number, highlight: string | null, up = celestialNorth) => {
  app.options({ ...clearSky, constellations: true, constellationNames: true, starNames: true, bodyNames: false, limitMag: 6, only: ['sun'] });
  app.engine.constellations.highlight = app.engine.meta.constellations.findIndex((c) => c.id === highlight);
  app.go(skyView(app.today, dir, up, fov), i);
};
const middle = (app: App, names: string[]) => norm(names.reduce<Vec3>((s, n) => add(s, dirAt(app, app.engine.starIndex(n), 0)), [0, 0, 0]));
const formatYears = (v: number) => (v === 0 ? 'today' : `${Math.abs(v).toLocaleString('en-US')} years ${v < 0 ? 'ago' : 'from now'}`);

export const starDrift: SceneDef = {
  id: 'star-drift', q: null, title: 'Drifting stars', question: 'Do the stars ever move?',
  answer: [
    'Yes, all of them, at many kilometres a second. They are so far away that you would not notice in a lifetime, but over tens of thousands of years the constellations come apart. A star\'s slide across the sky is its proper motion.',
    'In the Big Dipper, five of the seven stars travel together: they were born in the same cluster. The two at the ends, Alkaid and Dubhe, are going another way, so the Dipper will slowly bend out of shape. Orion hardly changes, because most of its bright stars are many times farther away.',
    'The movement comes from measured speeds and directions, carried on in straight lines. That is a good approximation over a mere 100,000 years, though speeds toward or away from us are less certain for some stars. Dim stars without a measured motion, and nebulae and clusters, are left out while the slider is off zero.',
  ],
  setup(app) {
    running = false;
    ghosts = true;
    mover = 'Arcturus';
    app.rate(0);
    const e = app.engine;
    const dipper = DIPPER.map((n) => e.starIndex(n));
    const ghostly = (view: string, pts: () => Vec3[]) => () => (ghosts && app.viewId === view ? pts() : []);
    e.lines.set('dipper', { space: 'sky', color: AMBER, alpha: 0.9, width: 2.5, pts: () => (app.viewId === 'dipper' ? dipper.map((s) => norm(starPos(e.catalog, s))) : []) });
    e.lines.set('dipper-then', { space: 'sky', color: PALE, alpha: 0.4, width: 1.5, dashes: 60, pts: ghostly('dipper', () => dipper.map((s) => dirAt(app, s, 0))) });
    e.meta.constellations.find((c) => c.id === 'Ori')!.lines.forEach((l, k) => e.lines.set(`orion${k}`, { space: 'sky', color: PALE, alpha: 0.4, width: 1.5, dashes: l.length * 6, pts: ghostly('orion', () => l.map((s) => dirAt(app, s, 0))) }));
    const track = (from: number, to: number) => (): Vec3[] => (app.viewId !== 'star' ? [] : Array.from({ length: 101 }, (_, i) => dirAt(app, e.starIndex(mover), from + ((to - from) * i) / 100)));
    e.lines.set('track', { space: 'sky', color: AMBER, alpha: 0.9, trail: true, pts: track(-DRIFT, DRIFT) });
    e.lines.set('spot', { space: 'sky', color: AMBER, alpha: 1, pts: () => (app.viewId === 'star' ? skyCircle(norm(starPos(e.catalog, e.starIndex(mover))), 1.2, 40) : []) });
  },
  views: [
    { id: 'dipper', label: 'Big Dipper', go: (a, i) => starField(a, i, middle(a, DIPPER), 42, null) },
    { id: 'orion', label: 'Orion', go: (a, i) => starField(a, i, middle(a, ['Betelgeuse', 'Rigel', 'Saiph', 'Bellatrix']), 42, 'Ori') },
    { id: 'star', label: 'Follow one star', go: (a, i) => starField(a, i, dirAt(a, a.engine.starIndex(mover), 0), 80, null) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'years', label: 'Time', min: -DRIFT, max: DRIFT, step: 500, get: () => app.engine.catalog.years, set: (v) => { running = false; app.engine.catalog.years = v; }, format: () => formatYears(Math.round(app.engine.catalog.years / 100) * 100) },
    { type: 'toggle', id: 'run', label: 'Run 10,000 years a second', get: () => running, set: (v) => { running = v; } },
    { type: 'buttons', id: 'now', label: '', actions: [{ id: 'reset', label: 'Back to today', run: () => { running = false; app.engine.catalog.years = 0; } }] },
    { type: 'toggle', id: 'ghost', label: "Keep today's shape as a dashed outline", get: () => ghosts, set: (v) => { ghosts = v; } },
    { type: 'choice', id: 'star', label: 'Follow', options: MOVERS.map((n) => ({ value: n, label: n })), get: () => mover, set: (v) => { mover = v; app.showView('star'); } },
    { type: 'readout', id: 'moved', label: 'The followed star has moved', value: () => {
      const s = app.engine.starIndex(mover);
      const c = app.engine.catalog;
      const off = angle(dirAt(app, s, c.years), dirAt(app, s, 0)) / DEG;
      return `${off.toFixed(1)}° (${(off / 0.52).toFixed(0)} Moon widths), now ${formatDistance(starDistPc(c, s) * AU_PER_PC)} away`;
    } },
  ],
  tick(app, f) {
    if (!running) return;
    const y = app.engine.catalog.years + f.dt * 10000;
    app.engine.catalog.years = y > DRIFT ? -DRIFT : y;
  },
  labels: (app, f) => (app.viewId === 'star' && f.view.mode === 'surface' ? [
    { key: 'mover', text: mover, dir: starPos(app.engine.catalog, app.engine.starIndex(mover)), kind: 'place', priority: 99, offset: 14 },
    ...[-DRIFT, 0, DRIFT].map((y): Label => ({ key: `t${y}`, text: formatYears(y), dir: dirAt(app, app.engine.starIndex(mover), y), kind: 'line', priority: 92, offset: -20 })),
  ] : []),
};

// ---- light travel time ----

let ago = 40;
let found: { exact: boolean; stars: LightMatch[] } = { exact: false, stars: [] };
const MAX_SHOWN = 12;
const thisYear = (app: App) => new Date(app.engine.clock.ms).getUTCFullYear();
const starColour = (m: LightMatch, app: App) => app.engine.starTarget(m.star.index, m.star.name);
const sphereDist = (years: number) => 4 * 40 * (years / 40) ** 0.95;
function setAgo(app: App, years: number): void {
  const before = found.stars[0]?.star.index;
  ago = Math.max(4, Math.round(years));
  found = starsAtLightAge(app.engine.catalog, app.engine.meta.named, ago);
  const e = app.engine;
  e.neighbourhood.shellPc = ago / LY_PER_PC;
  for (let i = 0; i < MAX_SHOWN; i++) {
    const m = found.stars[i];
    if (!m) { e.lines.remove(`ring${i}`); e.lines.remove(`ray${i}`); continue; }
    const p = starPos(e.catalog, m.star.index);
    e.lines.set(`ring${i}`, { space: 'sky', color: AMBER, alpha: 0.9, pts: skyCircle(norm(p), 1.3, 36) });
    e.lines.set(`ray${i}`, { space: 'world', color: AMBER, alpha: 0.55, trail: true, width: 1.5, pts: [scale(p, AU_PER_PC), [0, 0, 0]] });
  }
  const v = e.view;
  if (app.viewId === 'sphere' && v.mode === 'orbit') v.dist = sphereDist(ago) * AU_PER_LY;
  if (app.viewId === 'sky' && found.stars[0]!.star.index !== before) app.refreshView();
}

export const lightTime: SceneDef = {
  id: 'light-time', q: null, title: 'Looking back in time', question: 'How far back in time are we looking?',
  answer: [
    'As far as the light had to travel. Moonlight is 1.3 seconds old and sunlight 8 minutes. Most stars you can see are showing you light that left them tens to hundreds of years ago, and the Andromeda galaxy shows you 2.5 million years ago.',
    'Pick the year you were born. The ringed stars are the ones whose light set out at about that time and is reaching your eyes tonight. In the view from space they all sit on one sphere around us, which is as far as light can have come since then.',
    'It works the other way too. Anyone out there watching Earth tonight sees it as it was in that year. Beyond a few hundred light-years the distances, and so the dates, are uncertain by ten per cent or more.',
  ],
  setup(app) {
    ago = 40;
    app.options({ starNames: false, bodyNames: false, orbits: false });
    app.rate(0);
    app.engine.neighbourhood.visible = true;
    app.engine.neighbourhood.limitMag = 6.5;
    app.viewId = '';
    setAgo(app, thisYear(app) - 1987);
  },
  views: [
    { id: 'sky', label: 'In our sky', go: (a, i) => { a.options({ ...clearSky, constellations: true, constellationNames: true }); a.go(skyView(a.today, starDirOf(a, found.stars[0]!), celestialNorth, 62), i); } },
    { id: 'sphere', label: 'The sphere from outside', go: (a, i) => { a.options({ constellations: false, constellationNames: false }); a.go(gal({ kind: 'body', id: 'sun' }, sphereDist(ago), 210, 22), i); } },
  ],
  controls: (app) => {
    const to = (year: number) => () => setAgo(app, thisYear(app) - year);
    return [
      { type: 'slider', id: 'ago', label: 'Light that left in', min: Math.log10(4), max: Math.log10(2000), step: 0.0005, get: () => Math.log10(ago), set: (v) => setAgo(app, 10 ** v), format: () => `${formatYear(thisYear(app) - ago)} (${ago.toLocaleString('en-US')} years ago)` },
      { type: 'buttons', id: 'jump', label: '', actions: [{ id: 'moon', label: 'Moon landing, 1969', run: to(1969) }, { id: 'galileo', label: "Galileo's telescope, 1609", run: to(1609) }, { id: 'hastings', label: 'Battle of Hastings, 1066', run: to(1066) }] },
      { type: 'readout', id: 'stars', label: 'What you see tonight', value: () => {
        const at = (m: LightMatch) => `${m.star.name} (${formatYear(thisYear(app) - m.ly)})`;
        if (!found.exact) return `No naked-eye star matches that year. The closest is ${at(found.stars[0]!)}.`;
        const more = found.stars.length - 5;
        return `Light that left ${found.stars.slice(0, 5).map(at).join(', ')}${more > 0 ? ` and ${more} more named stars` : ''}`;
      } },
      { type: 'readout', id: 'solar', label: 'Closer to home, light left', value: () => {
        const [e, ms] = [position('earth', app.engine.clock.ms), app.engine.clock.ms];
        return (['moon', 'sun', 'saturn', 'pluto'] as const).map((id) => `${id === 'moon' || id === 'sun' ? 'the ' : ''}${BODY[id].name} ${formatLightTime(dist(position(id, ms), e))} ago`).join(', ');
      } },
    ];
  },
  labels: (app, f) => found.stars.slice(0, MAX_SHOWN).map((m, i): Label => ({
    key: `lt-${m.star.index}`, text: `${m.star.name}, ${formatYear(thisYear(app) - m.ly)}`, dir: sub(starPos(app.engine.catalog, m.star.index), f.eyePc), kind: 'place', priority: 99 - i * 0.1, offset: f.view.mode === 'surface' ? 14 : 5,
    onPick: () => app.select(starColour(m, app)),
  })),
};
const starDirOf = (app: App, m: LightMatch) => norm(starPos(app.engine.catalog, m.star.index));
