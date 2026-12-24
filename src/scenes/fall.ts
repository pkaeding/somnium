import { CRITICAL_B, schwarzschildAu } from '../core/blackhole';
import { apparent, appearsAt, fallShadow, lampShift, rsSeconds, stretch, tearAt, timeLeft } from '../core/fall';
import { DEG, formatDistance } from '../core/units';
import { add, addScaled, cross, norm, scale, type Vec3 } from '../core/vec';
import { deg, type OrbitView } from '../core/view';
import { deepPos } from '../data/deepsky';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

const TOP = 30, END = 0.05, SAFE = 16, FROM = 8, AROUND = 0.3;
const HOLES = [
  { id: 'star', label: 'Left by a dead star: 10 Suns', suns: 10 },
  { id: 'ours', label: 'At the middle of our galaxy: 4 million Suns', suns: 4.15e6 },
  { id: 'giant', label: 'In the galaxy M87: 6.5 billion Suns', suns: 6.5e9 },
] as const;
/** Everything looks the same at any mass, measured in radii of the hole, so the picture is always Sagittarius A*. */
const RS = schwarzschildAu(4.15e6);
const TARGET = { kind: 'point' as const, name: 'The black hole', pos: deepPos.get('sgr-a')!, min: RS * 0.01 };
let r = TOP;
let running = true;
let hole = 1;
/** Time since the faller was let go, on the watcher's clock, r_s/c. */
let watch = 0;
let drawn = '';

const suns = () => HOLES[hole]!.suns;
const time = (units: number): string => {
  const s = units * rsSeconds(suns());
  const n = (v: number) => Number(v.toPrecision(2)).toLocaleString('en-US');
  return s < 1e-3 ? `${n(s * 1e6)} millionths of a second` : s < 1 ? `${n(s * 1000)} thousandths of a second` : s < 120 ? `${n(s)} seconds` : s < 7200 ? `${n(s / 60)} minutes` : s < 172800 ? `${n(s / 3600)} hours` : `${n(s / 86400)} days`;
};
const far = (radii: number): string => formatDistance(radii * schwarzschildAu(suns()));
const slide = { toR: (p: number) => TOP * (END / TOP) ** p, toP: (x: number) => Math.log(x / TOP) / Math.log(END / TOP) };
/** The view widens on the way in, or the dark would fill it. */
const wide = (): number => 95 + 40 * Math.max(0, Math.min(1, Math.log(3 / r) / Math.log(3 / 0.15)));
const view = (dist: number, fov: number): OrbitView => ({ mode: 'orbit', target: TARGET, dist: dist * RS, yaw: deg(150), pitch: deg(13), fov });
const put = (app: App): void => {
  const v = app.engine.view;
  if (v.mode === 'orbit' && v.target === TARGET && !app.engine.travelling) { v.dist = (app.viewId === 'in' ? r : SAFE) * RS; if (app.viewId === 'in') v.fov = wide(); }
};
/** The faller, as the watcher sees them now. */
const ghost = () => { const at = appearsAt(watch, FROM), a = apparent(SAFE, at, AROUND); return { at, psi: a.psi, bright: lampShift(at, a.b) / lampShift(FROM, a.b) }; };
const graph = (app: App): void => app.chart({ title: 'Distance from the middle, on two clocks', alt: 'Graph of the faller’s distance from the centre of the black hole. On their own watch they reach the edge and then the middle. On a distant clock they creep toward the edge and never cross', height: 210, lift: true,
  draw: (c) => drawRecord(c, { from: 0, to: 46, cursor: watch, ticks: [0, 15, 30, 45], tick: (t) => (t ? time(t) : 'let go'),
    rows: [
      { name: 'What you see from afar', color: '#ffb38a', value: (t) => Math.max(1, appearsAt(t, FROM)), say: (v) => `${v < 1.0005 ? '1.000' : v.toPrecision(3)} × edge` },
      { name: 'What happens on their watch', color: '#8fc7ff', value: (t) => { const left = timeLeft(FROM) - t; return left > 0 ? (1.5 * left) ** (2 / 3) : 0; }, say: (v) => (v > 0 ? `${v.toPrecision(2)} × edge` : 'reached the middle') },
    ] }) });

export const fallIn: SceneDef = {
  id: 'black-hole', q: null, title: 'Falling into a black hole', question: 'What would you see if you fell into a black hole?',
  answer: [
    'Darkness ahead, but never all around. As you fall, the black disc grows and the whole sky bends round it. When you cross the edge, the point of no return, called the event horizon, it covers only about an eighth of your whole sky, and nothing marks the moment. You can still see the stars behind you.',
    'Inside, the middle is no longer a place ahead of you. It is a time in your future, and no rocket can avoid it any more than it can avoid tomorrow.',
    'Someone watching from afar sees something quite different. You slow down, turn red and fade at the edge, and they never see you cross.',
    'Size matters. A small black hole would pull you into a string long before the edge, which really is called spaghettification. With a giant one you would cross without feeling a thing.',
  ],
  setup(app) {
    r = TOP; running = true; hole = 1; watch = 0; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [] });
  },
  views: [
    { id: 'in', label: 'Fall in', go: (a, i) => { r = r <= END * 1.01 || !i ? TOP : r; running = true; a.engine.marks.marks = []; a.engine.blackHoles.falling = true; a.go(view(r, wide()), i); } },
    { id: 'afar', label: 'Watch from afar', go: (a, i) => { watch = 0; running = true; drawn = ''; a.engine.blackHoles.falling = false; a.engine.blackHoles.turn = 0; a.go(view(SAFE, a.engine.width < a.engine.height ? 88 : 50), i); graph(a); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'near', label: 'How close', min: 0, max: 1, step: 0.002, get: () => (app.viewId === 'afar' ? slide.toP(ghost().at) : slide.toP(r)), set: (p) => { if (app.viewId === 'afar') app.showView('in'); running = false; r = slide.toR(p); put(app); },
      format: () => { const x = app.viewId === 'afar' ? ghost().at : r; return x > 1 ? `${(x - 1).toPrecision(2)} × its radius outside` : `inside, ${Math.round((1 - x) * 100)}% of the way`; } },
    { type: 'toggle', id: 'play', label: 'Fall', get: () => running, set: (v) => { if (v && app.viewId !== 'afar' && r <= END * 1.01) r = TOP; if (v && app.viewId === 'afar' && watch >= 46) watch = 0; running = v; } },
    { type: 'slider', id: 'turn', label: 'Look away from the hole', min: 0, max: 180, step: 1, get: () => app.engine.blackHoles.turn / DEG, set: (v) => { if (app.viewId !== 'in') app.showView('in'); app.engine.blackHoles.turn = v * DEG; }, format: (v) => (v < 5 ? 'facing it' : v > 175 ? 'looking back' : `${Math.round(v)}°`) },
    { type: 'choice', id: 'hole', label: 'Which black hole', options: HOLES.map((h, i) => ({ value: String(i), label: h.label })), get: () => String(hole), set: (v) => { hole = Number(v); drawn = ''; } },
    { type: 'readout', id: 'state', label: 'Where you are', value: () => (app.viewId === 'afar' ? `Safe, ${far(SAFE)} out. Your friend is falling`
      : r > 3 ? `${far(r)} from the middle. A strong rocket could still take you home` : r > 1.5 ? `${far(r)} from the middle. No steady orbit is possible this close` : r > 1 ? `${far(r)} from the middle. Even light aimed sideways falls in from here` : r > END * 1.01 ? 'Past the edge. Every path now leads to the middle' : 'Nearly at the middle, where our physics runs out') },
    { type: 'readout', id: 'left', label: 'Time left on your watch', value: () => (app.viewId === 'afar' ? `Your friend had ${time(timeLeft(FROM))} when they let go. ${watch > timeLeft(FROM) ? 'It is long over for them' : ''}` : `${time(timeLeft(r))} to the middle${r > 1 ? `, of which the last ${time(timeLeft(1))} are inside` : ''}`) },
    { type: 'readout', id: 'dark', label: 'The black disc', value: () => { const a = app.viewId === 'afar' ? Math.asin(CRITICAL_B * Math.sqrt(1 - 1 / SAFE) / SAFE) : fallShadow(r); return `${Math.round((2 * a) / DEG)}° across, out of 360° all round`; } },
    { type: 'readout', id: 'pull', label: 'Pull between your head and feet', value: () => { const s = stretch(app.viewId === 'afar' ? SAFE : r, suns()); return s < 0.01 ? 'Too little to feel' : s < 1 ? 'A gentle tug' : s < 10 ? `${s.toPrecision(2)} times your weight. It hurts` : 'More than ten times your weight. You would be pulled apart'; } },
    { type: 'readout', id: 'tear', label: 'Where that becomes deadly', value: () => { const t = tearAt(suns()); return t > 1 ? `${far(t)} out, ${Math.round(t)} times farther than the edge` : `Inside, ${time(timeLeft(t))} before the middle`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The bending of light, the clocks and the pull are calculated for a hole that does not spin. Real ones do, which would skew the picture. The brightest light is toned down. The glowing gas is a drawing, sped up, and in real life its heat and X-rays would kill you first. Nobody knows what happens at the middle' },
  ],
  labels(app, f): Label[] {
    if (app.engine.travelling || app.viewId !== 'afar') return [];
    const g = ghost();
    return [{ key: 'faller', text: g.bright > 0.02 ? 'Your friend' : 'Your friend, faded from sight', dir: aim(f.pose.forward, f.pose.up, g.psi), kind: 'place', priority: 98, offset: 12 }];
  },
  tick(app, f) {
    if (app.engine.travelling) return;
    if (app.viewId === 'in') {
      if (running) { r = Math.max(END, r * Math.exp(-Math.min(f.dt, 0.1) * 0.28)); if (r <= END) running = false; }
      put(app);
    } else if (app.viewId === 'afar') {
      if (running) { watch = Math.min(46, watch + Math.min(f.dt, 0.1) * 1.8); if (watch >= 46) running = false; }
      put(app);
      const g = ghost(), b = Math.max(0, Math.min(1, g.bright));
      // White, then orange, then red, then gone.
      const hex = (x: number) => Math.round(255 * Math.max(0, Math.min(1, x))).toString(16).padStart(2, '0');
      const pos = add(f.eye, scale(aim(f.pose.forward, f.pose.up, g.psi), 10 * RS));
      app.engine.marks.marks = [{ pos, color: `#${hex(1)}${hex(0.1 + 0.9 * b)}${hex(b * b)}`, px: 18, alpha: Math.min(1, b * 1.6) }, { pos, color: '#8fc7ff', px: 26, alpha: 0.9, ring: true }];
      const key = `${Math.round(watch * 4)}|${hole}`;
      if (key !== drawn) { drawn = key; graph(app); }
    }
  },
};
/** A direction `psi` from straight ahead, to the left and a little up, clear of the disc's plane. */
function aim(forward: Vec3, up: Vec3, psi: number): Vec3 {
  const left = cross(up, forward), side = norm(addScaled(scale(up, 0.3), left, 1));
  return addScaled(scale(forward, Math.cos(psi)), side, Math.sin(psi));
}
