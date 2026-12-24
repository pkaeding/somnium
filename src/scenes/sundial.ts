import { causes, clockMoment, dial, equation, gap, hhmm, hourLine, hours, LOW, pattern, standard, sunLocal, sunOver, sunTime, zoneMinutes, zoneOf } from '../core/sundial';
import { localFrame } from '../core/observer';
import { spin } from '../core/ephemeris';
import { addScaled, scale, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { ASIDE, SundialLayer } from '../render/sundial';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

let view = 'dial';
let day = 0;
let clock = 15;
let year = 2026;
let drawn = '';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const date = (d: number) => new Date(Date.UTC(year, 0, 1 + d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const zone = (app: App) => zoneOf(app.location);
const now = (app: App) => app.engine.clock.ms;
/** The same moment by an unchanging clock, on any day of the year. */
const noon = (app: App, d: number) => { const t = Date.UTC(year, 0, 1 + d, 12); return t - standard(t, zone(app)) * 6e4; };
const local = (ms: number, app: App) => sunLocal(app.location.lat, sunOver(ms).dec, (sunTime(ms, app.location.lon) - 12) * 15);
const frame = (app: App) => localFrame(spin('earth', now(app)), 6371, app.location.lat, app.location.lon);
const world = (app: App, p: Vec3): Vec3 => { const f = frame(app); return addScaled(addScaled(scale(f.east, p[0]), f.north, p[1]), f.up, p[2]); };
const mins = (m: number) => { const a = Math.round(Math.abs(m)); return a < 60 ? `${a} minute${a === 1 ? '' : 's'}` : `${Math.floor(a / 60)} h ${a % 60} min`; };
const south = (app: App) => app.location.lat < 0;

function set(app: App): void { app.time(view === 'why' ? noon(app, day) : clockMoment(year, day, clock, zone(app))); }
function chart(app: App): void {
  if (view === 'why') {
    const c = (d: number) => causes(noon(app, d));
    const row = (name: string, color: string, value: (d: number) => number) => ({ name, color, value, say: (v: number) => (Math.abs(v) < 0.5 ? 'even' : `${mins(v)} ${v > 0 ? 'fast' : 'slow'}`), range: [-18, 18] as [number, number] });
    app.chart({ title: 'How fast or slow the Sun runs', alt: `Three curves over a year. The Sun is ahead or behind for two reasons that add up: ${mins(equation(noon(app, day)))} ${equation(noon(app, day)) > 0 ? 'fast' : 'slow'} on ${date(day)}`, height: 225, lift: true, draw: (k) => drawRecord(k, {
      from: 0, to: 364, cursor: day, ticks: [0, 90, 181, 273], tick: (t) => MONTHS[Math.round(t / 30.4)]!,
      rows: [row('The Sun against the clock', '#f0c15a', (d) => equation(noon(app, d))), row('From Earth’s oval path', '#8fc7ff', (d) => c(d).path), row('From Earth’s tilt', '#9fd6a0', (d) => c(d).tilt)].slice(0, app.engine.sideways ? 1 : 3) }) });
    return;
  }
  const svg = view === 'make' ? pattern(app.location.lat, app.location.name) : null;
  app.chart(svg ? { title: `A paper sundial for ${app.location.name}`, alt: 'A sheet with a dial marked in hours, and a triangle to cut out and stand on it', height: 620, lift: false, draw: (k) => {
    const got = fitCanvas(k); if (!got) return;
    const img = new Image();
    img.onload = () => { const s = Math.min(got.w / 210, got.h / 297); got.g.drawImage(img, (got.w - 210 * s) / 2, (got.h - 297 * s) / 2, 210 * s, 297 * s); };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } } : null);
}
function save(app: App): void {
  const svg = pattern(app.location.lat, app.location.name);
  if (!svg) { app.toast('This pattern does not work so near the equator. Choose a city farther from it.'); return; }
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `sundial-${app.location.name.toLowerCase().replace(/[^a-z]+/g, '-')}.svg` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  app.toast('Saved. Print it at full size on stiff paper.');
}
/** When the Sun is highest, by the clock. */
const high = (app: App) => 12 - gap(now(app), app.location).total / 60;

export const sundial: SceneDef = {
  id: 'sundial', q: null, title: 'Shadows and sundials', question: 'Why do a sundial and a clock disagree?',
  answer: [
    'A sundial shows where the Sun really is. A clock shows a tidy average, shared by a whole time zone, and moved an hour in summer. They can differ by minutes or by hours.',
    'The edge that casts the shadow, on the part called the gnomon, is parallel to the line Earth spins on. So its shadow turns evenly round it, and lies on the same line at the same hour in every season.',
    'Even with zones and summer time taken away, the Sun runs up to 16 minutes fast and 14 slow. The difference is called the equation of time. Earth’s path is a little oval, so it moves faster in January than in July. And its tilt makes the Sun’s eastward drift uneven.',
    'Look at the Sun at the same clock time every day for a year, and it draws a figure of eight on the sky, called an analemma.',
    'You can make a sundial for your own city from a sheet of paper. This page will draw the pattern.',
  ],
  perView: true,
  setup(app) {
    year = new Date(app.today).getUTCFullYear(); clock = 18; day = 195; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, deepSky: false, only: ['sun', 'earth'] });
    let key = '', pts: Vec3[] = [];
    const eight = () => { const k = `${app.location.name}/${app.location.lat}`; if (k !== key) { key = k; pts = Array.from({ length: 74 }, (_, i) => local(noon(app, i * 5), app)); } return pts; };
    app.engine.lines.set('sun-eight', { space: 'sky', color: '#fff0b0', width: 2.5, alpha: 0.9, pts: () => (view === 'why' ? eight().map((p) => world(app, p)) : []) });
  },
  views: ([['dial', 'The sundial'], ['why', 'The figure of eight'], ['make', 'Make your own']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = '';
    a.rate(0); set(a);
    const { lat, lon } = a.location, site = { kind: 'body' as const, body: 'earth' as const, lat, lon };
    a.engine.sundial.visible = id !== 'why';
    if (id !== 'why') { a.go({ mode: 'surface', site, az: south(a) ? 180 - ASIDE : ASIDE, alt: -39, fov: a.engine.width < a.engine.height ? 70 : 62 }, i); return; }
    const p = local(noon(a, 80), a), az = (Math.atan2(p[0], p[1]) * 57.2958 + 360) % 360;
    a.go({ mode: 'surface', site, az, alt: Math.max(14, Math.min(80, Math.asin(p[2]) * 57.2958)), fov: 92 }, i);
  } })),
  controls: (app) => {
    const days = { type: 'slider' as const, id: 'day', label: 'Day of the year', min: 0, max: 364, step: 1, get: () => day, set: (v: number) => { day = v; set(app); }, format: date };
    const down = () => local(now(app), app)[2] < 0.01;
    if (view === 'dial') return [
      { type: 'slider', id: 'clock', label: `By the clocks in ${app.location.name}`, min: 0, max: 23.75, step: 0.25, get: () => clock, set: (v) => { clock = v; set(app); }, format: hhmm },
      days,
      { type: 'readout', id: 'reads', label: 'The sundial says', value: () => (down() ? 'Nothing. The Sun is down' : `${hhmm(sunTime(now(app), app.location.lon))}. ${mins(gap(now(app), app.location).total)} ${gap(now(app), app.location).total < 0 ? 'behind' : 'ahead of'} the clock`) },
      { type: 'readout', id: 'place', label: 'Because of where you are', value: () => { const g = gap(now(app), app.location).place; return Math.abs(g) < 1 ? 'Nothing. The zone fits you' : `${mins(g)} ${g < 0 ? 'behind: you are west' : 'ahead: you are east'} of the line your clocks are set by`; } },
      { type: 'readout', id: 'summer', label: 'Because of summer time', value: () => (gap(now(app), app.location).summer ? 'An hour behind: the clocks have been put forward' : zoneMinutes(Date.UTC(year, 0, 1), zone(app)) === zoneMinutes(Date.UTC(year, 6, 1), zone(app)) ? 'Nothing. The clocks here never change' : 'Nothing at this time of year') },
      { type: 'readout', id: 'sun', label: 'Because of the Sun itself', value: () => { const e = equation(now(app)); return Math.abs(e) < 0.5 ? 'Nothing today' : `${mins(e)} ${e > 0 ? 'ahead' : 'behind'} today`; } },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The shadow is worked out from the real place of the Sun. The slope of the edge is ${Math.abs(app.location.lat).toFixed(0)}°, the same as your latitude${dial(app.location.lat).raised ? '. So near the equator that is almost flat, so it stands on legs' : ''}. A real shadow has a soft edge about 2 minutes wide` },
    ];
    if (view === 'why') return [
      days,
      { type: 'readout', id: 'sun', label: 'At the same clock time each day', value: () => { const e = equation(now(app)); return Math.abs(e) < 0.5 ? 'The Sun is on time' : `The Sun is ${mins(e)} ${e > 0 ? 'fast: farther on than it should be' : 'slow: it has not got there yet'}`; } },
      { type: 'readout', id: 'updown', label: 'Up and down', value: () => 'That is the seasons. The Sun is high in summer and low in winter, because Earth is tilted' },
      { type: 'readout', id: 'side', label: 'Side to side', value: () => 'That is the Sun running fast or slow. It comes from the oval path, once round in a year, and from the tilt, twice. Together they make one loop bigger than the other' },
      { type: 'readout', id: 'odd', label: 'You may have noticed', value: () => 'The shortest day does not have the latest sunrise. That comes a week or two later away from the tropics, because the Sun is slipping behind the clock' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `Each point is the real place of the Sun over ${app.location.name} at noon by the clock, with summer time ignored. The Sun and the figure are drawn at true size on the sky. Never look at the real Sun without a proper filter` },
    ];
    return [
      { type: 'buttons', id: 'save', label: 'The pattern', actions: [{ id: 'file', label: 'Save it to print', run: () => save(app) }] },
      { type: 'readout', id: 'how', label: 'Putting it together', value: () => (Math.abs(app.location.lat) < LOW ? `In ${app.location.name} the edge would lie almost flat, so this pattern will not work. Choose a city farther from the equator` : 'Print it on stiff paper. Cut out the dial and the triangle. Fold the tab, and glue it under the thick line, with the slope starting at the middle') },
      { type: 'readout', id: 'aim', label: 'Setting it up', value: () => `Lay it flat, with 12 toward true ${south(app) ? 'south' : 'north'}. A compass can be well off. Instead, wait for ${hhmm(high(app))} by the clock on ${date(day)}, and turn it until the shadow falls on 12` },
      days,
      { type: 'readout', id: 'fix', label: 'From sundial to clock', value: () => { const g = gap(now(app), app.location).total; return `On ${date(day)}, ${g < 0 ? 'add' : 'take away'} ${mins(g)}`; } },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The pattern is made for ${Math.abs(app.location.lat).toFixed(1)}° ${south(app) ? 'south' : 'north'}. It works along that whole line round the world. The file is made on your own computer, and nothing is sent anywhere` },
    ];
  },
  tick(app) {
    app.engine.sundial.lat = app.location.lat;
    app.engine.sundial.sun = local(now(app), app);
    const key = `${view}/${app.location.name}/${app.location.lat}/${view === 'why' ? day : ''}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app): Label[] => {
    if (app.engine.travelling || view === 'make') return [];
    if (view === 'why') {
      const tag = (d: number, text: string): Label => ({ key: `eight-${d}`, text, dir: world(app, local(noon(app, d), app)), kind: 'place', priority: 110, offset: 6 });
      return [tag(day, date(day)), ...([[171, 'June'], [354, 'December']] as const).filter(([d]) => Math.abs(d - day) > 40 && Math.abs(d - day) < 325).map(([d, t]) => tag(d, t))];
    }
    const d = dial(app.location.lat);
    return hours(d).map((h) => { const q = hourLine(d, h)![1]; return { key: `hour-${h}`, text: String(h), dir: world(app, SundialLayer.at([q[0] * 1.18, q[1] * 1.18, 0], app.location.lat)), kind: 'place' as const, priority: 100 + (h % 3 ? 0 : 5), offset: -8 }; });
  },
};
