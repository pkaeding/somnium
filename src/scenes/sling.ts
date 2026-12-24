import { position } from '../core/ephemeris';
import { probe, probeState } from '../core/probes';
import { kms, MEET, missed, nearest, paid, passing, passingSun, placeOn, RJ, speeds, trip, turn, VOYAGER, YEARS, type Aim, type Trip } from '../core/sling';
import { KM_S_PER_AU_DAY } from '../core/units';
import { add, addScaled, norm, sub, type Vec3 } from '../core/vec';
import { arrow } from '../render/lines';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400e3, YEAR = 365.25;
const [CRAFT, AWAY] = ['#8fd6c0', '#ff7d5c'];
let aim: Aim = { ...VOYAGER };
let done!: { t: Trip; s: ReturnType<typeof speeds>; saturn: ReturnType<typeof nearest> };
let without: Trip | null = null;
let drawn = '';

const daysNow = (app: App) => (app.engine.clock.ms - MEET) / DAY;
const jupiter = (app: App): Vec3 => position('jupiter', app.engine.clock.ms);
/** Days either side in the close view: until the path has straightened out. */
const reach = () => ((aim.near * 3 + 15) * RJ * KM_S_PER_AU_DAY) / done.s.jupiter;
const isVoyager = () => Math.abs(aim.near - VOYAGER.near) < 0.15 && Math.abs(aim.side - VOYAGER.side) < 1;
const round = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const side = (v: number): string => {
  const a = Math.abs(v), pole = v > 0 ? 'north' : 'south';
  return a < 15 ? 'behind it' : a < 65 ? `behind and ${pole}` : a < 115 ? `over the ${pole} pole` : a < 165 ? `in front and ${pole}` : 'in front of it';
};
function work(): void { const s = speeds(aim), t = trip(s.leaving); done = { s, t, saturn: nearest(t, 'saturn') }; drawn = ''; }
function closeUp(app: App, instant: boolean): void {
  app.options({ orbits: false, enlarge: 1, only: ['sun', 'jupiter'], bodyNames: true, deepSky: false, limitMag: 5, starNames: false });
  const j = jupiter(app);
  app.go({ mode: 'orbit', target: { kind: 'body', id: 'jupiter' }, dist: RJ * Math.max(95, aim.near * 14) * (app.engine.width < app.engine.height ? 1.6 : 1), yaw: Math.atan2(j[2], -j[0]) + 1.7, pitch: 0.95, fov: 50 }, instant);
}
function begin(app: App): void {
  if (app.viewId === 'after') { app.time(MEET); app.rate(50 * DAY / 1000); } else { app.time(MEET - 0.5 * reach() * DAY); app.rate((reach() * DAY) / 1000 / 5); }
}
function change(app: App, next: Aim, restart = true): void {
  aim = next; work();
  if (app.viewId === 'aim') closeUp(app, true);
  if (restart) begin(app);
  chart(app);
}
function chart(app: App): void {
  if (app.viewId === 'aim') {
    const R = reach(), top = Math.max(26, kms(passingSun(aim, 0).v), kms(passing(aim, 0).v)) * 1.05;
    app.chart({ title: 'The same pass, measured two ways', alt: 'Speed over the days of the pass. Seen from Jupiter the craft leaves as fast as it came. Seen from the Sun it leaves at a different speed', height: 190, lift: true, draw: (c) => drawRecord(c, {
      from: -R, to: R, cursor: Math.max(-R, Math.min(R, daysNow(app))), ticks: [-R, 0, R], tick: (d) => (d ? `${Math.abs(d).toFixed(0)} days ${d < 0 ? 'before' : 'after'}` : 'closest'), rows: [
        { name: 'Speed seen from Jupiter', color: '#8fc7ff', value: (d) => kms(passing(aim, d).v), say: (v) => `${v.toFixed(1)} km/s`, range: [0, top] },
        { name: 'Speed seen from the Sun', color: CRAFT, value: (d) => kms(passingSun(aim, d).v), say: (v) => `${v.toFixed(1)} km/s`, range: [0, top] }] }) });
    return;
  }
  const end = done.t.path.at(-1)!.d / YEAR;
  app.chart({ title: 'Speed round the Sun', alt: 'Speed over the years from the launch of Voyager 2, with a jump at Jupiter', height: 160, lift: true, draw: (c) => drawRecord(c, {
    from: -1.8, to: YEARS, cursor: Math.min(YEARS, daysNow(app) / YEAR), ticks: [0, 4, 8, 12], tick: (y) => (y ? `${y} years on` : 'Jupiter'), rows: [
      { name: 'Your craft', color: CRAFT, value: (y) => (y < 0 ? kms(probeState(probe('v2'), MEET + y * YEAR * DAY - 20 * DAY)?.v ?? [0, 0, 0]) || null : y > end ? null : kms(placeOn(done.t, y * YEAR).v)), say: (v) => `${v.toFixed(1)} km/s` }] }) });
}
const outcome = (): string => {
  const { t, saturn } = done;
  if (saturn.au < 0.15) return `You reached Saturn, ${(saturn.days / YEAR).toFixed(1)} years later${isVoyager() ? '. This is how Voyager 2 did it, and it used Saturn to go on to Uranus and Neptune' : ''}`;
  const lean = Math.abs(t.tilt) > 20 ? ` It has been thrown ${Math.abs(t.tilt).toFixed(0)}° out of the plane of the planets.` : '';
  if (t.far === Infinity) return `It is leaving the solar system for good.${lean}`;
  if (t.near < 1) return `It falls in toward the Sun, as close as ${t.near < 0.39 ? 'inside Mercury’s path' : t.near < 0.6 ? 'Mercury’s neighbourhood' : t.near < 0.8 ? 'Venus’s path' : 'Earth’s path'}, then climbs back out.${lean}`;
  return `It stays with the Sun, going out to ${t.far > 1000 ? 'the far edge of the solar system' : `${round(t.far)} times Earth’s distance`} and back.${lean}`;
};

export const sling: SceneDef = {
  id: 'slingshot', q: null, title: 'Stealing speed', question: 'How do you fly faster without any fuel?',
  answer: [
    'Fall past a moving planet. It pulls you along, and you leave with some of its speed. This is a gravity assist, or slingshot. Aim differently and it slows you down instead, or throws you up out of the plane of the planets.',
    'Seen from Jupiter there is no trick: a craft falls in, swings round, and leaves exactly as fast as it came, just in another direction. But Jupiter itself is doing 13 km a second. Turn your path so that you leave the way Jupiter is going, and its speed is added to yours.',
    'It is like bouncing a ball off the front of a moving train. The ball gains, and the train slows by an amount nobody will ever notice.',
    'Here you start as Voyager 2 did in 1979, arriving at its real speed and from its real direction. Its rocket alone would only have carried it a little beyond Jupiter. All you choose is how close to pass and on which side.',
  ],
  setup(app) {
    aim = { ...VOYAGER }; work(); without ??= missed();
    const e = app.engine, on = (view: string, pts: () => Vec3[]) => () => (app.viewId === view ? pts() : []);
    const arc = (a: number, b: number) => { const j = jupiter(app); return Array.from({ length: 161 }, (_, i) => { const u = a + ((b - a) * i) / 160, R = reach() * 2.2; return add(j, passing(aim, Math.sign(u) * Math.abs(u) ** 1.6 * R).r); }); };
    const here = () => { const R = reach() * 2.2, d = Math.max(-R, Math.min(R, daysNow(app))); return Math.sign(d) * Math.abs(d / R) ** (1 / 1.6); };
    e.lines.set('past', { space: 'world', color: CRAFT, width: 2.8, alpha: 1, pts: on('aim', () => arc(-1, here())) });
    e.lines.set('next', { space: 'world', color: CRAFT, width: 1.8, alpha: 0.5, dashes: 50, pts: on('aim', () => arc(here(), 1)) });
    e.lines.set('moving', { space: 'world', color: AWAY, width: 3, alpha: 1, pts: (f) => {
      if (app.viewId !== 'aim') return [];
      const j = jupiter(app), d = norm(sub(position('jupiter', e.clock.ms + DAY), j)), size = RJ * Math.max(12, aim.near * 1.6);
      return arrow(addScaled(j, d, RJ * 1.6), addScaled(j, d, size), norm(sub(f.eye, j)), size * 0.13);
    } });
    const before = Array.from({ length: 60 }, (_, i) => probeState(probe('v2'), MEET - (59 - i) * 11 * DAY)?.r).filter((r): r is Vec3 => !!r);
    e.lines.set('came', { space: 'world', color: CRAFT, width: 1.8, alpha: 0.6, pts: on('after', () => before) });
    e.lines.set('went', { space: 'world', color: CRAFT, width: 2.8, alpha: 1, pts: on('after', () => { const d = Math.max(0, daysNow(app)); return [...done.t.path.filter((p) => p.d < d).map((p) => p.r), placeOn(done.t, d).r]; }) });
    e.lines.set('goes', { space: 'world', color: CRAFT, width: 1.5, alpha: 0.4, dashes: 80, pts: on('after', () => done.t.path.map((p) => p.r)) });
    e.lines.set('without', { space: 'world', color: '#b9b3a6', width: 1.5, alpha: 0.6, dashes: 60, pts: on('after', () => without!.path.map((p) => p.r)) });
  },
  views: [
    { id: 'aim', label: 'Past Jupiter', go: (a, i) => { begin(a); closeUp(a, i); chart(a); } },
    { id: 'after', label: 'Where it goes next', go: (a, i) => { a.options({ orbits: true, enlarge: 300, only: null, bodyNames: true, deepSky: false, limitMag: 4.5, starNames: false }); begin(a); a.go(orbitView('sun', 34, 160, 58), i); chart(a); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'near', label: 'How close', min: Math.log10(1.05), max: Math.log10(80), step: 0.002, get: () => Math.log10(aim.near), set: (v) => change(app, { ...aim, near: 10 ** v }), format: (v) => `${round(10 ** v, 3)} × Jupiter’s radius` },
    { type: 'slider', id: 'side', label: 'Which side', min: -180, max: 180, step: 1, get: () => aim.side, set: (v) => change(app, { ...aim, side: v }), format: side },
    { type: 'buttons', id: 'try', label: 'Try', actions: [
      { id: 'voyager', label: 'Voyager 2’s aim', run: () => change(app, { ...VOYAGER }) },
      { id: 'brake', label: 'Slow down', run: () => change(app, { near: 45, side: 180 }) },
      { id: 'up', label: 'Out of the plane', run: () => change(app, { near: 22.7, side: -123 }) },
    ] },
    { type: 'readout', id: 'outcome', label: 'What happens', value: outcome },
    { type: 'readout', id: 'speed', label: 'Speed round the Sun', value: () => { const { before, after } = done.s; return `${before.toFixed(1)} km a second coming in, ${after.toFixed(1)} going out: ${Math.abs(after - before) < 0.3 ? 'no real change' : `${Math.abs(after - before).toFixed(1)} ${after > before ? 'gained' : 'lost'}`}`; } },
    { type: 'readout', id: 'jove', label: 'Speed seen from Jupiter', value: () => `${done.s.jupiter.toFixed(1)} km a second both ways. Only the direction changed, by ${turn(aim.near).toFixed(0)}°` },
    { type: 'readout', id: 'saturn', label: 'Can you hit Saturn?', value: () => { const n = done.saturn; return n.au < 0.15 ? 'Yes. A few puffs from its thrusters would do the rest' : `Missed by ${round(n.au)} times the distance from Earth to the Sun`; } },
    { type: 'readout', id: 'paid', label: 'What Jupiter paid', value: () => { const m = paid(aim); return `In a trillion years it will have ${done.s.after > done.s.before ? 'fallen behind' : 'got ahead'} by about ${m < 1 ? `${round(m * 100, 1)} cm` : `${round(m, 1)} m`}`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Only Jupiter pulls during the pass and only the Sun afterwards. That is enough to bring Voyager 2’s aim to Saturn within days of the real date. The grey dashes in the second view are where it would have gone without Jupiter' },
  ],
  labels(app, f): Label[] {
    if (app.engine.travelling) return [];
    const j = jupiter(app), d = daysNow(app), to = (p: Vec3): Vec3 => sub(p, f.eye);
    const at = app.viewId === 'aim' ? add(j, passing(aim, d).r) : placeOn(done.t, d).r;
    const out: Label[] = [{ key: 'sl-craft', text: isVoyager() ? 'Voyager 2' : 'Your craft', dir: to(at), kind: 'place', priority: 99, offset: 12 }];
    if (app.viewId === 'aim') { const m = norm(sub(position('jupiter', app.engine.clock.ms + DAY), j)); out.push({ key: 'sl-way', text: 'Jupiter’s way', dir: to(addScaled(j, m, RJ * Math.max(15, aim.near * 2))), kind: 'place', priority: 95, offset: -6 }); }
    return out;
  },
  tick(app) {
    const d = daysNow(app), clock = app.engine.clock;
    const at = app.viewId === 'aim' ? add(jupiter(app), passing(aim, d).r) : placeOn(done.t, d).r;
    app.engine.marks.marks = [{ pos: at, color: '#ffffff', px: 22, alpha: 1 }];
    if (clock.playing && clock.rate > 0 && (app.viewId === 'aim' ? d > reach() : d > done.t.path.at(-1)!.d)) { app.rate(0); app.refresh(); }
    const key = `${app.viewId}|${aim.near}|${aim.side}|${Math.round(app.viewId === 'aim' ? (d / reach()) * 80 : d / 40)}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
