import { craft, EARTH_KM, EVENTS, homeward, lead, moon, MOON_KM, ms, north, outbound, shoot, type Shot } from '../core/apollo';
import { DEG, KM_PER_AU } from '../core/units';
import { add, len, norm, rotateAbout, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

let view = 'trip';
let hour = 0;
let running = true;
let last = 0;
let drawn = '';
let ahead = 0;
let extra = 0;
let shot: Shot | null = null;
let fired = '';
const END = EVENTS.splash;
const n = (v: number, d = 3) => Number(v.toPrecision(d)).toLocaleString('en-US');
const earth = (app: App): Vec3 => app.engine.positionOf({ kind: 'body', id: 'earth' });
/** A place measured from the Earth, or from the Moon as it is now. */
const put = (app: App, r: Vec3): Vec3 => add(earth(app), scale(r, 1 / KM_PER_AU));
const byMoon = (app: App, r: Vec3, h: number): Vec3 => put(app, add(moon(hour).r, sub(r, moon(h).r)));
const aim = (): Shot => { const k = `${ahead}/${extra}`; if (k !== fired) { fired = k; shot = shoot(ahead, extra); } return shot!; };
const chapters: readonly (readonly [number, string, string])[] = [
  [0, 'Round the Earth', 'Apollo 11 lifts off on 16 July 1969, and circles the Earth one and a half times while everything is checked'],
  [EVENTS.away - 0.05, 'Go for the Moon', 'The engine burns for six minutes. At 10.8 km a second they are off, aimed at an empty patch of sky'],
  [5, 'Coasting', 'The engine is off. The Earth pulls back the whole way, so they go slower and slower. The craft turns gently, so that no side bakes'],
  [58, 'Over the top', 'At their slowest, under 1 km a second. Now the Moon’s pull wins, and they begin to speed up again'],
  [EVENTS.arrive - 0.5, 'Behind the Moon', 'They pass behind the Moon, out of touch, and fire the engine to slow down. If they did not, they would swing round and away again'],
  [EVENTS.arrive + 1, 'Round the Moon', 'A lap takes two hours, 111 km above the ground'],
  [EVENTS.land, 'On the ground', 'Neil Armstrong and Buzz Aldrin land, and later walk outside. Michael Collins goes on circling alone'],
  [EVENTS.lift, 'Together again', 'The top half of the lander brings them back up to Collins'],
  [EVENTS.leave - 0.1, 'Heading home', 'Behind the Moon again, one more push. Now it is downhill to Earth all the way'],
  [150, 'Falling to Earth', 'Faster and faster. They must meet the air at just the right slope: too steep and they burn, too shallow and they skip off'],
  [EVENTS.home - 0.3, 'Splashdown', 'They hit the air at 11 km a second, and come down by parachute into the Pacific on 24 July'],
];
const now = () => chapters.filter(([h]) => hour >= h).at(-1)!;
const clock = (h: number) => `Day ${Math.floor(h / 24) + 1}, ${Math.floor(h)} h in`;
function look(app: App, instant: boolean): void {
  const tall = app.engine.width < app.engine.height ? 1.45 : 1;
  // From above the plane of the Moon's path, a little to one side.
  const d = rotateAbout(north, norm(moon(EVENTS.arrive).r), 0.42), yaw = Math.atan2(-d[2], d[0]), pitch = Math.asin(d[1]);
  app.time(ms(hour));
  if (view === 'moon') app.go({ mode: 'orbit', target: { kind: 'body', id: 'moon' }, dist: (16000 * tall) / KM_PER_AU, yaw, pitch, fov: 45 }, instant);
  else app.go({ mode: 'orbit', target: { kind: 'between', a: 'earth', b: 'moon', t: 0.42 }, dist: (1.32e6 * tall) / KM_PER_AU, yaw, pitch, fov: 45 }, instant);
}
const verdict = (s: Shot): string => {
  if (s.ends === 'moon') return 'It hits the Moon, hard. Right idea, a touch too close';
  if (s.near < 3000) return `It just clears the Moon, by ${n(s.near)} km, and swings round behind. ${s.ends === 'round' ? 'With no more pushes it even falls back to Earth. That was the plan if the engine failed' : 'From there, one push puts you in orbit'}`;
  if (s.near < 2e4) return `Close. It passes ${n(s.near)} km from the Moon`;
  if (s.far < 3.4e5) return `Too slow. It climbs ${n(s.far)} km, and falls back to Earth`;
  return `It misses the Moon by ${n(s.near)} km. ${ahead < 25 ? 'By the time you get there, the Moon has moved on' : ahead > lead() + 3 ? 'You get there first, and the Moon has not arrived' : 'A small change makes a big miss'}`;
};
function chart(app: App): void {
  if (view === 'aim') { app.chart(null); return; }
  app.chart({ title: 'Speed and distance', alt: `Speed falls from 10.8 km a second to under 1 on the way out, and climbs again on the way home. Now ${len(craft(hour).v).toFixed(1)} km a second`, height: 165, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: END, cursor: hour, ticks: [24, 72, 120, 168], tick: (t) => `day ${t / 24 + 1}`, rows: [
      { name: 'Speed, from Earth', color: '#f0c15a', value: (t) => Math.log10(len(craft(t).v)), say: (v) => `${(10 ** v).toFixed(1)} km/s`, range: [-0.8, 1.05] },
      { name: 'Distance from Earth', color: '#8fc7ff', value: (t) => len(craft(t).r) - EARTH_KM, say: (v) => `${n(Math.max(0, v))} km`, range: [0, 4.1e5] }] }) });
}

export const apollo: SceneDef = {
  id: 'to-the-moon', q: null, title: 'How to get to the Moon', question: 'How do you get to the Moon?',
  answer: [
    'You don’t aim at it. The trip takes three days, and in that time the Moon moves a tenth of the way round its circle. So you aim at an empty place where the Moon is going to be.',
    'You also don’t drive there. One great push at the start does nearly all of it, and then you coast, like a ball thrown uphill. The Earth slows you the whole way, until the Moon’s pull takes over.',
    'Ride with Apollo 11, out and home. Then try a shot of your own.',
    'In all, 24 people had made this trip by 1972, and 12 of them walked on the Moon. In 2026, the four of Artemis II became the first since then to fly round it.',
  ],
  perView: true,
  setup(app) {
    hour = 0; running = true; drawn = ''; ahead = 0; extra = 0;
    app.rate(0);
    app.options({ orbits: false, bodyNames: true, starNames: false, only: ['sun', 'earth', 'moon'], deepSky: false, limitMag: 5 });
    const L = app.engine.lines, out = outbound(), home = homeward();
    const upto = (p: typeof out) => p.filter((s) => s.h <= hour);
    const flown = (p: typeof out) => () => { if (view !== 'trip') return []; const u = upto(p); return u.length ? [...u.map((s) => put(app, s.r)), ...(hour < p.at(-1)!.h ? [put(app, craft(hour).r)] : [])] : []; };
    L.set('ap-out', { space: 'world', color: '#f0c15a', width: 1.3, alpha: 0.35, pts: () => (view === 'trip' ? out.map((s) => put(app, s.r)) : []) });
    L.set('ap-home', { space: 'world', color: '#8fc7ff', width: 1.3, alpha: 0.35, pts: () => (view === 'trip' ? home.map((s) => put(app, s.r)) : []) });
    L.set('ap-out2', { space: 'world', color: '#f0c15a', width: 2.8, alpha: 1, pts: flown(out) });
    L.set('ap-home2', { space: 'world', color: '#8fc7ff', width: 2.8, alpha: 1, pts: flown(home) });
    // The Moon's own path while they are away.
    L.set('ap-moon', { space: 'world', color: '#cfcfcf', width: 1.2, alpha: 0.4, dashes: 60, pts: () => (view === 'moon' ? [] : Array.from({ length: 100 }, (_, i) => put(app, moon(i * 2.2).r))) });
    const close = (p: typeof out) => () => (view === 'moon' ? p.filter((s) => len(sub(s.r, moon(s.h).r)) < 3e4).map((s) => byMoon(app, s.r, s.h)) : []);
    L.set('ap-in', { space: 'world', color: '#f0c15a', width: 2, alpha: 0.85, pts: close(out) });
    L.set('ap-off', { space: 'world', color: '#8fc7ff', width: 2, alpha: 0.85, pts: close(home) });
    L.set('ap-lap', { space: 'world', color: '#ffffff', width: 1.3, alpha: 0.5, pts: () => (view === 'moon' ? Array.from({ length: 65 }, (_, i) => { const h = 90 + i * 0.0313; return byMoon(app, craft(h).r, h); }) : []) });
    L.set('ap-shot', { space: 'world', color: '#ff9e61', width: 2.4, alpha: 1, pts: () => (view === 'aim' ? aim().path.filter((s) => s.h <= Math.max(hour, EVENTS.away)).map((s) => put(app, s.r)) : []) });
    L.set('ap-shot2', { space: 'world', color: '#ff9e61', width: 1.2, alpha: 0.35, pts: () => (view === 'aim' ? aim().path.filter((s) => s.h < 140).map((s) => put(app, s.r)) : []) });
    L.set('ap-sight', { space: 'world', color: '#8fc7ff', width: 1.5, alpha: 0.8, dashes: 40, pts: () => (view === 'aim' ? [earth(app), put(app, rotateAbout(moon(EVENTS.away).r, north, ahead * DEG))] : []) });
  },
  views: ([['trip', 'There and back'], ['moon', 'Close to the Moon'], ['aim', 'Take your own shot']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; running = true;
    hour = id === 'moon' ? 71 : id === 'aim' ? EVENTS.away : 0;
    if (id === 'aim') running = false;
    look(a, i);
  } })),
  controls: (app) => {
    const span: [number, number] = view === 'aim' ? [EVENTS.away, 125] : [0, END];
    const slide = { type: 'slider' as const, id: 'hour', label: view === 'aim' ? 'Let it fly' : 'Hours since launch', min: span[0], max: Number(span[1].toFixed(1)), step: 0.1, get: () => hour, set: (v: number) => { hour = v; running = false; app.time(ms(v)); }, format: clock };
    const run = { type: 'toggle' as const, id: 'run', label: 'Keep it moving', get: () => running, set: (v: boolean) => { running = v; if (v && hour >= span[1] - 0.1) hour = span[0]; } };
    if (view === 'aim') return [
      { type: 'slider', id: 'ahead', label: 'Aim ahead of the Moon by', min: 0, max: 60, step: 0.5, get: () => ahead, set: (v) => { ahead = v; }, format: (v) => (v ? `${v.toFixed(1)}°` : 'nothing: straight at it') },
      { type: 'slider', id: 'extra', label: 'Push', min: -100, max: 100, step: 5, get: () => extra, set: (v) => { extra = v; }, format: (v) => (v ? `${Math.abs(v)} m/s ${v > 0 ? 'more' : 'less'} than Apollo` : 'the same as Apollo') },
      { type: 'readout', id: 'result', label: 'What happens', value: () => verdict(aim()) },
      { type: 'buttons', id: 'hint', label: 'Give up?', actions: [{ id: 'apollo', label: 'Aim as Apollo did', run: () => { ahead = lead(); extra = 0; hour = EVENTS.away; running = true; } }] },
      slide, run,
      { type: 'readout', id: 'fine', label: 'How good must it be?', value: () => 'At the start they were doing about 10,800 metres a second. Ten metres a second too many or too few moves the far end by thousands of kilometres. So they made small corrections on the way' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Every shot is worked out from the pull of the Earth and the Moon, from Apollo 11’s own starting height and moment. The Sun’s pull is left out' },
    ];
    return [
      slide, run,
      { type: 'readout', id: 'part', label: 'Now', value: () => { const c = now(); return `${c[1]}. ${c[2]}`; } },
      { type: 'readout', id: 'far', label: 'How far', value: () => { const c = craft(hour); return `${n(Math.max(0, len(c.r) - EARTH_KM))} km from Earth, ${n(Math.max(0, len(sub(c.r, moon(hour).r)) - MOON_KM))} km from the Moon`; } },
      { type: 'readout', id: 'speed', label: 'How fast', value: () => `${len(craft(hour).v).toFixed(2)} km a second, as seen from Earth${view === 'moon' ? `, and ${len(sub(craft(hour).v, moon(hour).v)).toFixed(2)} as seen from the Moon` : ''}` },
      { type: 'readout', id: 'eight', label: 'Why a figure of eight?', value: () => 'They go round the Earth one way and the Moon the other. That way, if the engine had failed behind the Moon, the Moon itself would have flung them back toward home. Apollo 13 came home that way' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The Moon is where it was in July 1969. The path is worked out from the pull of the Earth and the Moon to fit the logged times and heights, and its speeds match the log. It is kept in the plane of the Moon’s path, which the real one was near. The climb from the ground, and the landing, are left out. Earth and Moon are at true size and distance' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    const end = view === 'aim' ? 125 : END;
    if (running && !app.engine.travelling) { hour = Math.min(end, hour + dt * (view === 'moon' ? 0.9 : view === 'trip' && hour < EVENTS.away ? 0.7 : 5)); if (hour >= end) running = false; app.time(ms(hour)); }
    const key = `${view}/${hour.toFixed(1)}`; if (key !== drawn) { drawn = key; chart(app); }
    const marks = [];
    if (view === 'aim') { const s = aim().path, p = s.filter((q) => q.h <= Math.max(hour, EVENTS.away)).at(-1)!; marks.push({ pos: put(app, p.r), color: '#ff9e61', px: 16 }); }
    else marks.push({ pos: put(app, craft(hour).r), color: '#ffffff', px: 16 });
    if (view !== 'moon') marks.push({ pos: put(app, moon(EVENTS.arrive).r), color: '#cfcfcf', px: 16, ring: true, alpha: 0.7 });
    app.engine.marks.marks = marks;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, r: Vec3, priority: number, offset: number): Label => ({ key, text, dir: sub(put(app, r), f.eye), kind: 'place', priority, offset });
    if (view === 'aim') return [tag('ap-there', 'The Moon in 3 days', moon(EVENTS.arrive).r, 110, -28), ...(hour > EVENTS.away ? [tag('ap-you', 'You', aim().path.filter((q) => q.h <= hour).at(-1)!.r, 105, 10)] : [])];
    return [tag('ap-craft', hour >= EVENTS.land && hour < EVENTS.lift ? 'Collins' : 'Apollo 11', craft(hour).r, 120, 10), ...(view === 'trip' && hour < 50 ? [tag('ap-there', 'Where the Moon will be', moon(EVENTS.arrive).r, 100, -28)] : [])];
  },
};
