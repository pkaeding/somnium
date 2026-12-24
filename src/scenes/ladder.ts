import { position } from '../core/ephemeris';
import { BERLIN, CAPE, flatSun, jupiterGap, late, moonDistance, moonNight, nearest, onSun, shadows, sight, sunDistance, SYENE, TAHITI, toward, TRANSIT, VARDO, type Spot } from '../core/ladder';
import { polePointing } from '../core/motion';
import { starPos } from '../core/stars';
import { DEG, KM_PER_AU } from '../core/units';
import { add, addScaled, cross, dot, norm, scale, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { drawPatch } from '../ui/twoviews';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000, STICK = 1100;
const [ONE, TWO] = ['#ffb38a', '#8fc7ff'];
const NORTH = polePointing(2000);
let lat = 31.2;
let second = false;
let night = 0;
let start = 0;
let drawn = '';
let field: { x: number; y: number; r: number }[] = [];

const round = (v: number, d = 3): string => Number(v.toPrecision(d)).toLocaleString('en-US');
const million = (km: number): string => `${round(km / 1e6)} million km`;
const year = (app: App) => new Date(app.today).getUTCFullYear();
const pair = (app: App): [Spot, Spot] => (app.viewId === 'sun' ? [VARDO, TAHITI] : [BERLIN, CAPE]);
const here = (app: App): Spot => pair(app)[second ? 1 : 0];
const from = (app: App, s: Spot, body: 'moon' | 'sun', fov: number, instant: boolean): void =>
  app.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: s.lat, lon: s.lon }, az: 180, alt: 40, fov, track: body }, instant);

/** Sky around the Moon as flat x (east), y (north), degrees. */
function moonPatch(app: App) {
  const a = sight(BERLIN, 'moon', night), b = sight(CAPE, 'moon', night), mid = norm(add(a, b));
  const north = norm(addScaled(NORTH, mid, -dot(NORTH, mid))), east = cross(north, mid);
  const flat = (d: Vec3) => ({ x: -dot(d, east) / DEG, y: dot(d, north) / DEG });
  if (!field.length) {
    const c = app.engine.catalog, near = Math.cos(6 * DEG);
    for (let i = 0; i < Math.min(40000, c.position.length / 3); i++) { const d = norm(starPos(c, i)); if (dot(d, mid) > near) field.push({ ...flat(d), r: Math.max(0.6, 2.4 - Math.log10(i + 1) * 0.4) }); }
  }
  const r = Math.asin(1737.4 / moonDistance(night).truth) / DEG;
  return { span: 3, dots: field, discs: [{ ...flat(a), r, color: ONE, fill: 'rgba(255,179,138,0.35)', name: BERLIN.name }, { ...flat(b), r, color: TWO, fill: 'rgba(143,199,255,0.35)', name: CAPE.name }] };
}
function sunPatch(app: App) {
  const ms = app.engine.clock.ms, path = (s: Spot) => Array.from({ length: 41 }, (_, i): [number, number] => { const [x, y] = onSun(s, TRANSIT + (i - 20) * 720e3); return [-x, y]; });
  const dot_ = (s: Spot, color: string) => { const [x, y] = onSun(s, ms); return { x: -x, y, r: 0.031, color, fill: '#120c06' }; };
  return { span: 2.3, discs: [{ x: 0, y: 0, r: 1, color: '#ffd98a', fill: '#7a5520' }, dot_(VARDO, ONE), dot_(TAHITI, TWO)], paths: [{ pts: path(VARDO), color: ONE }, { pts: path(TAHITI), color: TWO }] };
}
function chart(app: App): void {
  const v = app.viewId;
  if (v === 'moon') app.chart({ title: 'Both views, laid over the same stars', alt: 'The Moon as seen from Berlin and from Cape Town at the same moment, against the same stars. The two discs are more than a degree apart', height: 230, lift: true, draw: (c) => drawPatch(c, moonPatch(app)) });
  else if (v === 'sun') app.chart({ title: 'Venus crossing, 1769. Orange: Norway. Blue: Tahiti', alt: 'The path of Venus across the Sun in 1769 from Norway and from Tahiti: two nearly parallel lines a small gap apart', height: 230, lift: true, draw: (c) => drawPatch(c, sunPatch(app)) });
  else if (v === 'light') app.chart({ title: 'Jupiter’s distance, and Io’s lateness', alt: 'Graph over 400 days. As Earth moves away from Jupiter, the eclipses of its moon Io fall up to 16 minutes behind, then catch up again', height: 210, lift: true,
    draw: (c) => drawRecord(c, { from: 0, to: 400, cursor: Math.max(0, Math.min(400, (app.engine.clock.ms - start) / DAY)), ticks: [0, 100, 200, 300, 400], tick: (t) => (t ? `${t} days` : 'nearest'), rows: [
      { name: 'Distance to Jupiter', color: '#8fc7ff', value: (t) => jupiterGap(start + t * DAY) * KM_PER_AU, say: million }, { name: 'Io’s eclipses run late by', color: ONE, value: (t) => late(start + t * DAY, start), say: (m) => `${m.toFixed(1)} minutes` }] }) });
  else app.chart(null);
}

const by = (app: App, o: Record<string, () => string>): string => (o[app.viewId] ?? o.earth!)();

export const ladder: SceneDef = {
  id: 'how-we-know', q: null, title: 'How do we know?', question: 'How did anyone measure the universe without leaving home?',
  answer: [
    'One step at a time, with each answer used to get the next. Astronomers call it the cosmic distance ladder. It starts with the shadow of a stick and ends with the speed of light, and none of it needed a rocket.',
    'Earth: at noon on midsummer the Sun shone straight down a well in Syene, Egypt, but cast a shadow in Alexandria. Around 240 BCE Eratosthenes saw that the difference showed the curve of the ground between them.',
    'The Moon and Sun: look at something from two far-apart places and it shifts against what lies behind. If you know how far apart you stood, the shift tells you the distance. The shift is called parallax.',
    'Light: in 1676 Ole Rømer noticed that eclipses of Jupiter’s moon Io ran late when Jupiter was far away. The moon was on time. The light had farther to come.',
    'The next rung, to the stars, is in “Measuring the stars”.',
  ],
  setup(app) {
    lat = 31.2; second = false; drawn = ''; field = [];
    night = moonNight(app.today); start = nearest(app.today);
    app.rate(0);
    const e = app.engine, world = (view: string, pts: () => Vec3[]) => () => (app.viewId === view ? pts() : []);
    const sticks: [string, () => Spot, string][] = [['well', () => SYENE, TWO], ['stick', () => ({ name: '', lat, lon: SYENE.lon }), ONE]];
    for (const [key, at, color] of sticks) {
      e.lines.set(`stick-${key}`, { space: 'world', color, width: 5, alpha: 1, pts: world('earth', () => [toward(at(), e.clock.ms, 0), toward(at(), e.clock.ms, STICK)]) });
      // Sunlight arrives all but parallel. It just clears the top of the stick.
      e.lines.set(`ray-${key}`, { space: 'world', color: '#ffe08a', width: 2, alpha: 0.85, pts: world('earth', () => { const top = toward(at(), e.clock.ms, STICK), sun = norm(scale(position('earth', e.clock.ms), -1)); return [addScaled(top, sun, 11000 / KM_PER_AU), addScaled(top, sun, -STICK / KM_PER_AU)]; }) });
      e.lines.set(`down-${key}`, { space: 'world', color, width: 1.5, alpha: 0.6, dashes: 14, pts: world('earth', () => [toward(at(), e.clock.ms, 0), position('earth', e.clock.ms)]) });
    }
    e.lines.set('light', { space: 'world', color: '#ffe08a', width: 2.5, alpha: 0.9, trail: true, pts: world('light', () => [position('jupiter', e.clock.ms), position('earth', e.clock.ms)]) });
  },
  views: [
    { id: 'earth', label: '1. Earth, by shadows', go: (a, i) => {
      const s = shadows(year(a), lat);
      a.options({ orbits: false, enlarge: 1, only: ['earth'], bodyNames: false, ground: true, atmosphere: true, deepSky: false, starNames: false });
      a.time(s.ms); a.rate(0);
      // From due east of the sticks, so that the curve between them is seen side on, with the Sun to the left.
      const sun = norm(scale(position('earth', s.ms), -1)), out = norm(cross(NORTH, sun));
      const pos = toward({ name: '', lat: 40, lon: SYENE.lon }, s.ms, -600);
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'The two sticks', pos, min: 3000 / KM_PER_AU }, dist: (6371 * (a.engine.width < a.engine.height ? 3.4 : 2.3)) / KM_PER_AU, yaw: Math.atan2(-out[2], out[0]), pitch: Math.asin(out[1]), fov: 50 }, i); chart(a);
    } },
    { id: 'moon', label: '2. The Moon, from two cities', go: (a, i) => { a.options({ orbits: false, enlarge: 1, only: null, bodyNames: false, ground: false, atmosphere: false, deepSky: false, starNames: false }); a.time(night); a.rate(0); from(a, here(a), 'moon', 4, i); chart(a); } },
    { id: 'sun', label: '3. The Sun, with Venus', go: (a, i) => { a.options({ orbits: false, enlarge: 1, only: null, bodyNames: false, ground: false, atmosphere: false, deepSky: false, starNames: false }); a.time(TRANSIT); a.rate(0); from(a, here(a), 'sun', 0.9, i); chart(a); } },
    { id: 'light', label: '4. Light, by Jupiter’s moon', go: (a, i) => { a.options({ orbits: true, enlarge: 700, only: ['sun', 'earth', 'jupiter'], bodyNames: true, ground: true, atmosphere: true, deepSky: false }); a.time(start); a.rate(12 * DAY / 1000); a.go(orbitView('sun', 15, 40, 62), i); chart(a); } },
  ],
  controls: (app) => [
    { type: 'readout', id: 'how', label: 'What they measured', value: () => by(app, {
      earth: () => { const s = shadows(year(app), lat); return `At noon the Sun is ${s.stick.toFixed(1)}° from overhead at the orange stick and ${s.well.toFixed(1)}° at the blue one. The walk between them is ${round(s.walk)} km`; },
      moon: () => { const m = moonDistance(night); return `Seen from Berlin and from Cape Town at the same moment, the Moon shifts by ${m.shift.toFixed(2)}°, about ${(m.shift / 0.52).toFixed(1)} times its own width`; },
      sun: () => `Venus’s track is ${sunDistance(TRANSIT).gap.toFixed(0)} seconds of arc apart from the two places. That is a coin seen from ${round(0.024 / (sunDistance(TRANSIT).gap / 3600 * DEG), 2)} metres away`,
      light: () => `Io goes behind Jupiter every 42½ hours, but late in the year the eclipses are seen up to ${late(start + 199 * DAY, start).toFixed(0)} minutes behind time` }) },
    { type: 'readout', id: 'sum', label: 'The sum', value: () => by(app, {
      earth: () => { const s = shadows(year(app), lat), a = s.stick - s.well; return `${a.toFixed(1)}° is one part in ${(360 / a).toFixed(1)} of a circle, so all the way round is ${(360 / a).toFixed(1)} × ${round(s.walk)} km`; },
      moon: () => `The cities are ${round(moonDistance(night).base)} km apart in a straight line, which we know from step 1. That side and two angles fix the triangle`,
      sun: () => { const d = sunDistance(TRANSIT); return `Kepler’s laws say Venus was ${(d.share * 100).toFixed(1)}% of the way to the Sun. The places are ${round(d.base)} km apart as the Sun sees them, from step 1`; },
      light: () => `Light crosses ${million((jupiterGap(start + 199 * DAY) - jupiterGap(start)) * KM_PER_AU)} more, known from step 3, in those extra minutes` }) },
    { type: 'readout', id: 'got', label: 'The answer', value: () => by(app, {
      earth: () => `${round(shadows(year(app), lat).round)} km round. The true figure, pole to pole, is 40,008 km`,
      moon: () => `${round(moonDistance(night).km)} km away that night`,
      sun: () => `${million(sunDistance(TRANSIT).km)}. In 1771 Thomas Hornsby worked out 151 million from the real sightings`,
      light: () => `${round(((jupiterGap(start + 199 * DAY) - jupiterGap(start)) * KM_PER_AU) / (late(start + 199 * DAY, start) * 60))} km a second. Rømer’s own timings gave a value about a quarter too low` }) },
    { type: 'slider', id: 'lat', label: 'Step 1: move the orange stick', min: 28, max: 65, step: 0.1, get: () => lat, set: (v) => { lat = v; if (app.viewId !== 'earth') app.showView('earth'); }, format: (v) => (Math.abs(v - 31.2) < 0.3 ? 'Alexandria' : `${v.toFixed(0)}° north`) },
    { type: 'readout', id: 'flat', label: 'What if Earth were flat?', value: () => { if (app.viewId !== 'earth') return 'See step 1'; const s = shadows(year(app), lat); return `Then this shadow would mean the Sun is only ${round(flatSun(s.walk, s.stick), 2)} km up. Move the stick and that answer changes, so it cannot be right. The answer for a round Earth stays put`; } },
    { type: 'toggle', id: 'place', label: 'Steps 2 and 3: stand at the other place', get: () => second, set: (v) => { second = v; if (app.viewId !== 'moon' && app.viewId !== 'sun') app.showView('moon'); else from(app, here(app), app.viewId === 'sun' ? 'sun' : 'moon', app.viewId === 'sun' ? 0.9 : 4, true); } },
    { type: 'readout', id: 'where', label: 'Standing in', value: () => (app.viewId === 'moon' || app.viewId === 'sun' ? here(app).name + (second ? '. Everything looks upside down next to the northern view, because you are' : '') : 'Out in space, to see how it works') },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The angles come from today’s precise positions of the Sun, Moon and planets, so these sums come out better than the real ones did. The sticks are 1,100 km tall so that you can see them. Io’s lateness is worked out from the known speed of light, not timed here' },
  ],
  labels(app, f): Label[] {
    if (app.engine.travelling || app.viewId !== 'earth') return [];
    const at = (s: Spot, text: string): Label => { const p = toward(s, app.engine.clock.ms, STICK * 1.25); return { key: `l-${text}`, text, dir: [p[0] - f.eye[0], p[1] - f.eye[1], p[2] - f.eye[2]], kind: 'place', priority: 95, offset: -22 }; };
    return [at(SYENE, 'Syene'), at({ name: '', lat, lon: SYENE.lon }, Math.abs(lat - 31.2) < 0.3 ? 'Alexandria' : 'Second stick')];
  },
  tick(app) {
    if (app.viewId === 'light' && app.engine.clock.ms > start + 400 * DAY) app.time(start);
    const key = `${app.viewId}|${app.viewId === 'light' ? Math.round((app.engine.clock.ms - start) / DAY / 2) : app.viewId === 'sun' ? Math.round(app.engine.clock.ms / 60e3) : 0}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
