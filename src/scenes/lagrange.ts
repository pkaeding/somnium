import { drift, HEAVY, LOOP, near, PARK, points, type P2, type Rock } from '../core/lagrange';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'webb';
let spot = 4;
let running = true;
let turning = false;
let last = 0;
let days = 0;
let years = 0;
let turn = 0;
let rock: Rock = { at: [0, 0], v: [0, 0] };
let trail: P2[] = [];
const FIVE = points(HEAVY), SIZE = 1.75;
const release = () => { rock = { at: near(HEAVY, spot), v: [0, 0] }; trail = [rock.at]; years = 0; running = true; };
const flat = (p: P2): Vec3 => { const c = Math.cos(turn), s = Math.sin(turn), x = p[0] * c - p[1] * s, y = p[0] * s + p[1] * c; return [x * SIZE, 0, -y * SIZE]; };
/** Close to Earth: 1 unit is this many km, and the Sun is far off to the left. */
const KM = 620000, EARTH_AT = -1.45;
const webb = (d: number): Vec3 => { const a = (2 * Math.PI * d) / LOOP.days; return [EARTH_AT + (PARK - LOOP.near * 0.6 * Math.cos(a)) / KM, (LOOP.up * Math.cos(a)) / KM, (LOOP.side * Math.sin(a)) / KM]; };
const PLACES = [
  'Between the Sun and Earth. Good for watching the Sun without a break: the SOHO spacecraft has been here since 1996',
  'Beyond Earth, on the side away from the Sun. Good for watching the dark sky: Webb and Euclid are here',
  'On the far side of the Sun. Nobody has found a use for it, since the Sun always hides it from us',
  'A sixth of a circle ahead of the planet. Things can stay here for good. Jupiter’s holds hundreds of thousands of asteroids',
  'A sixth of a circle behind the planet. As safe as the one ahead, and just as full of asteroids at Jupiter',
];
const calm = () => spot > 3;
const far = () => { const p = FIVE[spot - 1]!; return Math.hypot(rock.at[0] - p[0], rock.at[1] - p[1]); };

export const lagrange: SceneDef = {
  id: 'where-to-park-a-telescope', q: null, title: 'Where to park a telescope', question: 'Where do you park a space telescope?',
  answer: [
    'Not just anywhere: nothing stays still in space. But there are five special places, the Lagrange points, that go round the Sun in step with the Earth. Two of them are 1.5 million km away, four times as far as the Moon.',
    'The James Webb telescope is at the one on Earth’s night side, L2. From there the Sun, Earth and Moon are always in the same direction. So one sunshade keeps out the heat of all three, and Webb stays colder than minus 220 °C.',
    'It is not quite a parking space. It is more like balancing a pencil on its tip. Webb loops round the spot, and every few weeks gives itself a gentle push.',
  ],
  perView: true,
  setup(app) {
    view = 'webb'; spot = 4; turning = false; turn = 0; days = 0; release();
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4.5, deepSky: false, galaxy: false });
    const L = app.engine.lines, five = (f: () => Vec3[]) => () => (view === 'five' ? f().map(onStage) : []), close = (f: () => Vec3[]) => () => (view === 'webb' ? f().map(onStage) : []);
    L.set('lg-path', { space: 'world', color: '#7fb4ff', width: 1.3, alpha: 0.5, pts: five(() => circle([0, 0, 0], [0, 1, 0], SIZE)) });
    L.set('lg-trail', { space: 'world', color: '#f0c15a', width: 2, alpha: 1, trail: true, pts: five(() => trail.map(flat)) });
    [3, 4].forEach((i) => L.set(`lg-tri${i}`, { space: 'world', color: '#ece6d8', width: 1, alpha: 0.35, dashes: 50, pts: five(() => [flat([-HEAVY, 0]), flat(FIVE[i]!), flat([1 - HEAVY, 0])]) }));
    L.set('lg-sun', { space: 'world', color: '#f0c15a', width: 1.4, alpha: 0.6, dashes: 40, pts: close(() => [[-2.2, 0, 0], [EARTH_AT + PARK / KM + 0.55, 0, 0]]) });
    L.set('lg-moon', { space: 'world', color: '#cfcfcf', width: 1.2, alpha: 0.6, pts: close(() => circle([EARTH_AT, 0, 0], [0, 1, 0], 384400 / KM)) });
    L.set('lg-loop', { space: 'world', color: '#f0c15a', width: 1.6, alpha: 0.75, pts: close(() => Array.from({ length: 121 }, (_, i) => webb((i / 120) * LOOP.days))) });
    L.set('lg-look', { space: 'world', color: '#8fd0ff', width: 1.4, alpha: 0.8, pts: close(() => { const w = webb(days); return [w, [w[0] + 0.3, w[1] + 0.55, w[2]]]; }) });
  },
  views: ([['webb', 'Where Webb is'], ['five', 'All five places']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; if (id === 'five') release(); running = true;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The place', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: id === 'webb' ? -1.45 : -Math.PI / 2, pitch: id === 'webb' ? 0.42 : 1.15, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'webb' ? [
    { type: 'toggle', id: 'run', label: 'Let the days pass', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'day', label: 'On this loop', value: () => `Day ${Math.floor(days % LOOP.days) + 1} of about ${LOOP.days}` },
    { type: 'readout', id: 'why', label: 'Why does it keep up?', value: () => 'Farther from the Sun, a spacecraft should fall behind the Earth. But here Earth’s pull adds to the Sun’s, by just enough to hurry it along. So both take exactly one year' },
    { type: 'readout', id: 'loop', label: 'Why loop round, and not sit still?', value: () => 'On the spot itself Earth would block part of the sunlight, and Webb runs on sunlight. The loop is wider than the Moon’s path, and never enters the shadow' },
    { type: 'readout', id: 'fix', label: 'Can anyone go and mend it?', value: () => 'No. It is four times as far as anyone has ever been. When its fuel runs out, after perhaps 20 years, it will drift off round the Sun' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Distances are to scale, and the loop is about the right size, though its true shape is less even. Earth is drawn about ten times too big, and Webb far more. The Sun is 100 times farther off to the left' },
  ] : [
    { type: 'choice', id: 'spot', label: 'Let a rock go near', options: ['1: inside', '2: outside', '3: far side', '4: ahead', '5: behind'].map((label, i) => ({ value: String(i + 1), label: `Place ${label}` })), get: () => String(spot), set: (v) => { spot = Number(v); release(); } },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'again', label: 'Let go again', run: () => { release(); app.refresh(); } }] },
    { type: 'readout', id: 'what', label: 'This place', value: () => PLACES[spot - 1]! },
    { type: 'readout', id: 'fate', label: 'The rock', value: () => `${years.toFixed(1)} years on: ${calm() && far() < 0.6 ? 'still here. It wanders in loops round the spot, but never leaves' : far() < 0.06 ? 'still near, but starting to slide' : 'gone. The smallest nudge grows and grows'}` },
    { type: 'toggle', id: 'turning', label: 'Show it all going round', get: () => turning, set: (v) => { turning = v; if (!v) turn = 0; } },
    { type: 'readout', id: 'why', label: 'Why do 4 and 5 hold?', value: () => 'Odd, but true: a rock that starts to slide is turned aside by the going-round, and curls back. It works as long as the big one is at least 25 times as heavy as the small one' },
    { type: 'readout', id: 'earth', label: 'Does Earth have any?', value: () => 'Two small asteroids are known to share our path ahead of us. Jupiter may have more than a million' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The rock follows the real laws, but the planet is made ten times as heavy as Jupiter so that things happen fast. The picture turns with the planet, so the planet seems to stand still' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    const spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 }, still = app.engine.travelling;
    if (view === 'webb') {
      if (running && !still) days += dt * 9; const m = (2 * Math.PI * days) / 27.3, r = 384400 / KM;
      app.engine.stage.balls = [{ id: 'earth', pos: [EARTH_AT, 0, 0], r: 0.1, spin, sun: [-900, 0, 0], ambient: 0.04 }, { id: 'moon', pos: [EARTH_AT + r * Math.cos(m), 0, -r * Math.sin(m)], r: 0.035, spin, sun: [-900, 0, 0], ambient: 0.06 }];
      app.engine.marks.marks = [{ pos: onStage(webb(days)), color: '#f0c15a', px: 32 }, { pos: onStage([EARTH_AT + PARK / KM, 0, 0]), color: '#ffffff', px: 14, ring: true, alpha: 0.8 }]; return;
    }
    if (running && !still && (calm() || far() < 1.2) && years < 60) { const step = dt * 1.6; for (let i = 0; i < 4; i++) { rock = drift(HEAVY, rock, step / 4); trail.push(rock.at); } if (trail.length > 900) trail.splice(0, trail.length - 900); years += step / (2 * Math.PI); }
    if (turning && !still) turn += dt * 0.5;
    app.engine.stage.balls = [{ id: 'sun', pos: flat([-HEAVY, 0]), r: 0.17, spin, sun: [9, 9, 9] }, { id: 'jupiter', pos: flat([1 - HEAVY, 0]), r: 0.09, spin, sun: flat([-HEAVY, 0]), ambient: 0.1 }];
    app.engine.marks.marks = [...FIVE.map((p, i): Mark => ({ pos: onStage(flat(p)), color: i > 2 ? '#9be28c' : '#ff7a6b', px: 18, ring: true })), { pos: onStage(flat(rock.at)), color: '#f0c15a', px: 26 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'webb') return [tag('lg-w', 'Webb', webb(days)), tag('lg-e', 'Earth', [EARTH_AT, 0, 0], 26), tag('lg-s', 'Sunlight', [-2, 0, 0], -14)];
    return [tag('lg-c', 'Sun', flat([-HEAVY, 0]), 22), tag('lg-p', 'Planet', flat([1 - HEAVY, 0]), 40), ...FIVE.map((p, i) => tag(`lg-${i}`, String(i + 1), flat(p), i === 0 ? -20 : 14))];
  },
};
