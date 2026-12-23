import { AHEAD, GALAXY, LIGHT, ONWARD, ORBIT, PER_YEAR, REST, SLANT, spinSpeed, WARMER } from '../core/moving';
import { rng } from '../core/galaxy';
import { DEG, kmToAu } from '../core/units';
import { add, addScaled, cross, dot, norm, rotateAbout, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

let view = 'spin';
let clock = 0;
let since = 0;
let last = 0;
let running = true;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const TILT: Vec3 = [Math.sin(23.4 * DEG), Math.cos(23.4 * DEG), 0];
/** Seconds for one drawn turn, and for one drawn year. */
const DAY = 9, YEAR = 7;
const speeds: Record<string, (app: App) => number> = { spin: (a) => spinSpeed(a.location.lat), orbit: () => ORBIT, galaxy: () => GALAXY, light: () => REST };
/** You, on the drawn Earth. */
function you(app: App, t: number, r = 1.4): Vec3 { const lat = app.location.lat * DEG, side = norm([Math.cos(23.4 * DEG), -Math.sin(23.4 * DEG), 0]); return add(scale(TILT, r * Math.sin(lat)), scale(rotateAbout(side, TILT, (2 * Math.PI * t) / DAY), r * Math.cos(lat))); }
/** Three planets winding along behind the Sun. Stretch along the way is squeezed. */
const TRAIN = [{ name: 'Earth', r: 0.3, years: 1, color: '#7fb4ff' }, { name: 'Mars', r: 0.48, years: 1.88, color: '#ff8a5c' }, { name: 'Jupiter', r: 0.85, years: 11.86, color: '#f0c79a' }] as const;
const STEP = 1.05;
const coil = (p: (typeof TRAIN)[number], back: number): Vec3 => { const a = (2 * Math.PI * (clock / YEAR - back)) / p.years + p.r * 7; return addScaled([p.r * Math.cos(a), 0, -p.r * Math.sin(a)], ONWARD, -back * STEP); };
const SHADES = ['#3f6dff', '#6f8fe0', '#a7a7c4', '#d99a80', '#ff7a45'];
let sky: { all: Vec3[][]; sets: Motes[] } | null = null;
function dome(): NonNullable<typeof sky> {
  const d = rng(8), all: Vec3[][] = SHADES.map(() => []);
  for (let i = 0; i < 16000; i++) { const z = 2 * d() - 1, a = 2 * Math.PI * d(), r = Math.sqrt(1 - z * z), p: Vec3 = [r * Math.cos(a), z, r * Math.sin(a)]; all[Math.min(4, Math.floor((dot(p, AHEAD) + 1) * 2.5))]!.push(p); }
  return { all, sets: all.map((l, i) => ({ at: new Float32Array(l.length * 3), color: SHADES[i]!, px: 11, alpha: 0.3 })) };
}

export const moving: SceneDef = {
  id: 'how-fast-are-you-moving', q: null, title: 'How fast are you moving?', question: 'How fast are you moving right now?',
  answer: [
    'Sitting still? That depends on what you compare with. The Earth is turning, and going round the Sun. The Sun is going round the galaxy, and the galaxy is falling through space.',
    'You feel none of it, because it is so smooth. We only feel changes of speed. In a steady aeroplane you can pour a drink, and the Earth is far steadier than that.',
    'There is no single true answer. All motion is motion against something. Step outward through the views, and watch the number grow.',
  ],
  perView: true,
  setup(app) {
    view = 'spin'; clock = 0.55 * DAY; since = 0; running = true; sky = null;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 5, deepSky: false, galaxy: false });
    const L = app.engine.lines;
    L.set('mv-you', { space: 'world', color: '#f0c15a', width: 2.6, alpha: 1, trail: true, pts: () => (view === 'spin' ? Array.from({ length: 61 }, (_, i) => onStage(you(app, clock - (i / 60) * DAY * 0.7, 1.42))).reverse() : []) });
    L.set('mv-axis', { space: 'world', color: '#ece6d8', width: 1.2, alpha: 0.5, pts: () => (view === 'spin' ? [onStage(scale(TILT, 1.4)), onStage(scale(TILT, 1.85))] : []) });
    L.set('mv-orbit', { space: 'world', color: '#7fb4ff', width: 1.6, alpha: 0.7, pts: () => (view === 'orbit' ? circle([0, 0, 0], [0, 1, 0], 1.9).map(onStage) : []) });
    for (const p of TRAIN) L.set(`mv-${p.name}`, { space: 'world', color: p.color, width: 1.8, alpha: 0.85, trail: true, pts: () => (view === 'galaxy' ? Array.from({ length: 141 }, (_, i) => onStage(add(coil(p, (1 - i / 140) * 3.2), HEAD))) : []) });
    L.set('mv-sun', { space: 'world', color: '#fff2c0', width: 1.6, alpha: 0.7, trail: true, pts: () => (view === 'galaxy' ? [onStage(addScaled(HEAD, ONWARD, -3.2 * STEP)), onStage(HEAD)] : []) });
    L.set('mv-ahead', { space: 'world', color: '#ffffff', width: 2, alpha: 0.9, pts: () => (view === 'light' ? [onStage([0, 0, 0]), onStage(scale(AHEAD, 2.4))] : []) });
  },
  views: ([['spin', 'With the Earth’s spin'], ['orbit', 'Round the Sun'], ['galaxy', 'Round the galaxy'], ['light', 'Against everything']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; since = 0; a.engine.marks.marks = []; a.engine.stage.balls = [];
    if (id === 'light') sky ??= dome(); a.engine.motes.sets = id === 'light' ? sky!.sets : [];
    // Look at the winding paths from the side, and at the sky ahead a little from one side.
    const from = id === 'galaxy' ? norm(add(norm(cross(ONWARD, [0, 1, 0])), scale([0, 1, 0], 0.2))) : id === 'light' ? norm(add(AHEAD, rotateAbout([0, 1, 0], AHEAD, 1.2))) : norm([0, id === 'spin' ? 0.3 : 0.9, 1]);
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'You', pos: STAGE_AT, min: kmToAu(STAGE_KM) * 1.5 }, dist: kmToAu(STAGE_KM) * (id === 'light' ? 9.4 : 8.6), yaw: Math.atan2(-from[2], from[0]), pitch: Math.asin(from[1]), fov: 45 }, i);
  } })),
  controls: (app) => {
    const v = () => speeds[view]!(app), against = { spin: 'the middle of the Earth', orbit: 'the Sun', galaxy: 'the middle of the galaxy', light: 'the oldest light there is' }[view]!;
    const truth = (s: string) => ({ type: 'readout' as const, id: 'truth', label: 'How true is it', value: () => s });
    return [
      { type: 'readout', id: 'speed', label: `Against ${against}`, value: () => `${n(v() * 3600)} km an hour${v() > 1 ? `, or ${n(v(), 3)} km every second` : ''}` },
      { type: 'readout', id: 'gone', label: 'Since you chose this view', value: () => `You have gone ${n(v() * since, 3)} km${v() * since > 384400 ? `: ${n((v() * since) / 384400)} times as far as the Moon` : v() * since > 40000 ? ': farther than once round the Earth' : ''}` },
      { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => running, set: (x) => { running = x; } },
      ...(view === 'spin' ? [
        { type: 'readout' as const, id: 'why', label: 'It depends where you are', value: () => `At the equator it is ${n(spinSpeed(0) * 3600, 3)} km an hour, faster than sound. At the poles you only turn on the spot. You are set to ${Math.abs(app.location.lat).toFixed(0)}° ${app.location.lat < 0 ? 'south' : 'north'}: change it under “Sky from”` },
        truth('The Earth is sped up about ten thousand times. The gold trail is the way you have come'),
      ] : view === 'orbit' ? [
        { type: 'readout' as const, id: 'why', label: 'How far is that?', value: () => 'You move by the whole width of the Earth in seven minutes. In a year you travel some 940 million km, and end up where you began' },
        truth('The path is to scale and very nearly round. The Sun and the Earth are drawn far too big'),
      ] : view === 'galaxy' ? [
        { type: 'readout' as const, id: 'why', label: 'So the planets wind through space', value: () => `Seen from the galaxy, each planet draws a long coil. The flat plane of the planets is tipped ${SLANT.toFixed(0)}° to the way we are going. The planets don’t trail behind the Sun, though: they swing ahead of it and behind it by turns` },
        { type: 'readout' as const, id: 'never', label: 'You never come back', value: () => `Each birthday you are ${n(PER_YEAR)} times the Sun’s distance farther on. No part of you has ever been in the same place twice` },
        truth(`The directions are real. The coils are squeezed about ${Math.round((PER_YEAR * TRAIN[0].r) / STEP)} times along their length, and the distances between planets are evened out. The speed round the galaxy is known to about 5%`),
      ] : [
        { type: 'readout' as const, id: 'why', label: 'What can it be measured against?', value: () => 'The faint glow left from the beginning of the universe comes from every side. It is the nearest thing there is to a fixed background. If you move, the glow ahead looks slightly warmer, and the glow behind slightly cooler' },
        { type: 'readout' as const, id: 'warm', label: 'How we know', value: () => `Toward the border of Leo and Crater the sky is ${WARMER.toFixed(2)} thousandths of a degree warmer than average. That gives our speed to better than one part in a thousand. It is ${((REST / LIGHT) * 100).toFixed(2)}% of the speed of light` },
        { type: 'readout' as const, id: 'group', label: 'And the whole galaxy?', value: () => 'The Milky Way and its neighbours together go faster still: about 620 km a second. The Sun’s way round the galaxy happens to point partly backward just now' },
        truth('The colours show the real pattern, with orange for warmer. The difference is only about one part in a thousand, and the finer speckle is left out'),
      ]),
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (!app.engine.travelling) since += dt; if (running) clock += dt;
    const spin = { pole: TILT, prime: rotateAbout(norm([Math.cos(23.4 * DEG), -Math.sin(23.4 * DEG), 0]), TILT, (2 * Math.PI * clock) / DAY - app.location.lon * DEG) }, m: Mark[] = [];
    if (view === 'spin') { const p = you(app, clock, 1.42); app.engine.stage.balls = [{ id: 'earth', pos: [0, 0, 0], r: 1.4, spin, sun: [300, 200, 500], ambient: 0.12 }]; if (dot(p, sub(f.eye, STAGE_AT)) > 0) m.push({ pos: onStage(p), color: '#f0c15a', px: 34 }); }
    if (view === 'orbit') { const a = (2 * Math.PI * clock) / YEAR, p: Vec3 = [1.9 * Math.cos(a), 0, -1.9 * Math.sin(a)]; app.engine.stage.balls = [{ id: 'sun', pos: [0, 0, 0], r: 0.22, spin, sun: [9, 9, 9] }, { id: 'earth', pos: p, r: 0.13, spin, sun: [0, 0, 0], ambient: 0.05 }]; }
    if (view === 'galaxy') { m.push({ pos: onStage(HEAD), color: '#fff2c0', px: 60 }); for (const p of TRAIN) m.push({ pos: onStage(add(coil(p, 0), HEAD)), color: p.color, px: 26 }); }
    if (view === 'light' && sky) { const look = norm(sub(f.eye, STAGE_AT)); sky.all.forEach((l, i) => { let c = 0; const s = sky!.sets[i]!; for (const p of l) if (dot(p, look) > 0.08) s.at.set([p[0] * 1.8, p[1] * 1.8, p[2] * 1.8], 3 * c++); s.count = c; }); }
    app.engine.marks.marks = m;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'spin') { const p = you(app, clock, 1.42); return dot(p, sub(f.eye, STAGE_AT)) > 0 ? [tag('mv-u', 'You', p)] : []; }
    if (view === 'orbit') { const a = (2 * Math.PI * clock) / YEAR; return [tag('mv-u', 'You', [1.9 * Math.cos(a), 0, -1.9 * Math.sin(a)], 20)]; }
    if (view === 'galaxy') return [tag('mv-s', 'The Sun', HEAD, -24), ...TRAIN.map((p) => tag(`mv-p${p.name}`, p.name, add(coil(p, 0), HEAD)))];
    return [tag('mv-w', 'The way we are going', scale(AHEAD, 2.4), -14)];
  },
};
/** Where the Sun is drawn, so that the coils behind it fill the picture. */
const HEAD: Vec3 = scale(ONWARD, 1.45);
