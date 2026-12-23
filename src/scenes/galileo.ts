import { lit, look, MOONS, moonsAt, NEARER, NIGHTS, venus, type Scheme } from '../core/galileo';
import { position } from '../core/ephemeris';
import { polePointing } from '../core/motion';
import { cameraFov } from '../core/telescope';
import { len, norm, scale, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import { BODY, type BodyId } from '../data/bodies';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const NORTH = polePointing(1610);
const DAY = 864e5;
const HOUR = 36e5;
const COLORS = { io: '#f0c15a', europa: '#8fc7ff', ganymede: '#ff9e61', callisto: '#b9a7e8' } as const;
let view = 'jupiter';
let night = 0;
let hours = 0;
let names = false;
let poor = true;
let day = 0;
let scheme: Scheme = 'sun';
let running = false;
let last = 0;
let drawn = '';
const VENUS0 = Date.UTC(1610, 9, 1, 17);
const MOON = Date.UTC(1609, 10, 30, 17, 30);
const VIEWS: Record<string, { body: BodyId; field: number }> = { moon: { body: 'moon', field: 0.62 }, jupiter: { body: 'jupiter', field: 0.38 }, venus: { body: 'venus', field: 0.035 } };
/** Turned up for the screen, as an eye at the telescope adapts. */
const BRIGHT: Record<string, number> = { moon: 1.9, jupiter: 2.2, venus: 1.1 };
const now = () => (view === 'moon' ? MOON : view === 'jupiter' ? NIGHTS[night]!.ms + hours * HOUR : VENUS0 + day * DAY);
const glass = () => view !== 'plan';
const fov = (app: App) => cameraFov(VIEWS[view]!.field, app.eyepieceSize(), Math.min(app.engine.width, app.engine.height));
function dress(app: App): void { app.eyepiece(glass()); app.canvasFilter(glass() && poor ? `blur(${view === 'jupiter' ? 0.6 : 1.4}px) brightness(${BRIGHT[view]!})` : glass() ? `brightness(${BRIGHT[view]!})` : ''); }
function aim(app: App, instant: boolean): void {
  app.time(now());
  const b = VIEWS[view]!.body, d = norm(sub(position(b, now()), position('earth', now())));
  app.go({ ...skyView(now(), d, NORTH, fov(app)), track: b }, instant);
}
const written = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function weave(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, from = Date.UTC(1610, 0, 7), to = Date.UTC(1610, 0, 16), foot = h - 18, X = (t: number) => 44 + ((t - from) / (to - from)) * (w - 54), Y = (m: number) => foot / 2 - (m / 12) * (foot / 2);
  const all = Array.from({ length: w - 54 }, (_, i) => { const t = from + (i / (w - 54)) * (to - from); return { t, m: moonsAt(t) }; });
  MOONS.forEach((id, k) => { g.strokeStyle = COLORS[id]; g.lineWidth = 1.4; g.beginPath(); all.forEach((q, i) => (i ? g.lineTo : g.moveTo).call(g, X(q.t), Y(q.m[k]!.east))); g.stroke(); });
  g.strokeStyle = 'rgba(236,230,216,0.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(44, Y(0)); g.lineTo(w - 10, Y(0)); g.stroke();
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('east', 0, 8); g.fillText('Jupiter', 0, Y(0)); g.fillText('west', 0, foot - 6);
  g.textAlign = 'center'; for (const d of [7, 9, 11, 13, 15]) g.fillText(`${d} Jan`, Math.max(60, Math.min(w - 20, X(Date.UTC(1610, 0, d, 12)))), h - 7);
  g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(now()), 0); g.lineTo(X(now()), foot); g.stroke();
}
function chart(app: App): void { app.chart(view === 'jupiter' ? { title: 'The same nine days, all at once', alt: 'Four waves weave from one side of Jupiter to the other, the outer moons slowly and the inner ones fast', height: 130, lift: true, draw: weave } : null); }
/** Places on the plan, one AU to 1.6 stage units, with the Earth in the middle or the Sun. */
const K = 1.6;
const flat = (p: Vec3): Vec3 => [p[0] * K, 0, p[2] * K];
function plan() { const v = venus(now(), scheme), mid: Vec3 = scheme === 'sun' ? v.sun : [0, 0, 0]; return { earth: flat(sub([0, 0, 0], mid)), sun: flat(sub(v.sun, mid)), venus: flat(sub(v.venus, mid)), hub: flat(scale(v.sun, NEARER)) }; }

export const galileo: SceneDef = {
  id: 'galileo', q: null, title: 'What Galileo saw', question: 'How did a small telescope move the Earth?',
  answer: [
    'In 1609 nearly everyone thought that everything in the sky went round the Earth. Then Galileo Galilei built a telescope no better than a cheap toy one today, and looked up. In little over a year it had shown him three things that did not fit.',
    'The Moon has mountains, so it is a place, not a perfect glowing ball. Jupiter has moons of its own, so not everything goes round us. And Venus shows every shape from a full disc to a thin crescent, so it must go round the Sun.',
    'Go through his nights in order. Read what he wrote, and see if you would have worked it out.',
  ],
  perView: true,
  setup(app) {
    night = 0; hours = 0; names = false; poor = true; day = 0; scheme = 'sun'; running = false; drawn = '';
    app.rate(0);
    const L = app.engine.lines, on = (f: () => Vec3[]) => () => (view === 'plan' ? f().map(onStage) : []);
    L.set('gl-main', { space: 'world', color: '#f0c15a', width: 1.4, alpha: 0.7, pts: on(() => circle([0, 0, 0], [0, 1, 0], K)) });
    L.set('gl-venus', { space: 'world', color: '#cfd8ff', width: 1.6, alpha: 0.9, pts: on(() => (scheme === 'sun' ? circle([0, 0, 0], [0, 1, 0], 0.723 * K) : circle(plan().hub, [0, 1, 0], 0.723 * NEARER * K))) });
    L.set('gl-deferent', { space: 'world', color: '#cfd8ff', width: 1, alpha: 0.4, dashes: 60, pts: on(() => (scheme === 'earth' ? circle([0, 0, 0], [0, 1, 0], NEARER * K) : [])) });
    L.set('gl-sight', { space: 'world', color: '#8fc7ff', width: 1.3, alpha: 0.6, dashes: 30, pts: on(() => { const p = plan(); return [p.earth, p.venus]; }) });
  },
  views: ([['moon', 'The Moon'], ['jupiter', 'Jupiter'], ['venus', 'Venus'], ['plan', 'Two ways to explain it']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; running = false; hours = 0;
    a.engine.stage.balls = [];
    const field = { ground: false, atmosphere: false, orbits: false, enlarge: 1, constellations: false, constellationNames: false, starNames: false, deepSky: false, galaxy: false } as const;
    if (id !== 'plan') { a.options({ ...field, bodyNames: false, only: null, reach: 8.5 }); dress(a); aim(a, i); return; }
    a.options({ ...field, bodyNames: false, only: [], reach: null, limitMag: 4 }); dress(a); a.time(now()); running = true;
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The plan', pos: STAGE_AT, min: (STAGE_KM / 149597870.7) * 1.5 }, dist: (STAGE_KM / 149597870.7) * 7.6, yaw: 0.4, pitch: 0.95, fov: 45 }, i);
  } })),
  controls: (app) => {
    const blur = { type: 'toggle' as const, id: 'poor', label: 'Through his poor glass (off: a good one)', get: () => poor, set: (v: boolean) => { poor = v; dress(app); } };
    const truth = (s: string) => ({ type: 'readout' as const, id: 'truth', label: 'How true is it', value: () => s });
    if (view === 'moon') return [
      { type: 'readout', id: 'date', label: 'On this evening', value: () => `${written(MOON)}, about when he began to draw it` },
      { type: 'readout', id: 'see', label: 'Look along the edge of the light', value: () => 'In his glass it was ragged, not smooth. In the dark part, bright points stood out: peaks that caught the sunrise while the valleys below them were still in night. He had seen the same thing in the mountains at home' },
      { type: 'readout', id: 'mean', label: 'Why it mattered', value: () => 'The sky was supposed to be perfect, and nothing like the Earth. He even worked out from the shadows that the mountains are kilometres high' },
      blur, truth('The Moon is lit as it was that evening. Its hollows and peaks come from a photograph, so the ragged edge does not show as it did to him. The blur is a guess at how his glass showed it'),
    ];
    if (view === 'jupiter') return [
      { type: 'slider', id: 'night', label: 'Night', min: 0, max: NIGHTS.length - 1, step: 1, get: () => night, set: (v) => { night = v; hours = 0; running = false; aim(app, true); }, format: (v) => `${NIGHTS[v]!.day} 1610` },
      { type: 'readout', id: 'wrote', label: 'What he wrote', value: () => { const q = NIGHTS[night]!; return q.said ? `“${q.said}”` : 'Nothing'; } },
      { type: 'readout', id: 'then', label: 'What it tells you', value: () => NIGHTS[night]!.then },
      { type: 'toggle', id: 'names', label: 'Name the dots', get: () => names, set: (v) => { names = v; } },
      { type: 'toggle', id: 'run', label: 'Watch for ten hours', get: () => running, set: (v) => { running = v; if (v && hours >= 10) hours = 0; } },
      blur,
      { type: 'readout', id: 'pull', label: 'Why it mattered', value: () => 'People said that the Earth could not move, or it would leave the Moon behind. Here was Jupiter, which moves for certain, keeping hold of four' },
      truth('The moons are worked out for those very hours, and stand where he drew them, night after night. East is to the left. The words are Albert van Helden’s translation of his book, Starry Messenger. He gave the hour on only some nights, so the rest are set to early evening'),
    ];
    const venusRead = { type: 'readout' as const, id: 'lit', label: 'How much is lit', value: () => { const v = look(now()); return `${Math.round(lit(now(), view === 'plan' ? scheme : 'sun') * 100)}%. It is ${v.from.toFixed(0)}° from the Sun${view === 'plan' ? '' : `, and ${v.wide.toFixed(0)} seconds of arc wide: ${v.wide > 40 ? 'about as big as Jupiter looks' : 'a tiny disc'}`}`; } };
    const slide = { type: 'slider' as const, id: 'day', label: 'Date', min: 0, max: view === 'plan' ? 584 : 135, step: 1, get: () => day, set: (v: number) => { day = v; running = false; if (view === 'venus') aim(app, true); else app.time(now()); }, format: (v: number) => written(VENUS0 + v * DAY) };
    const run = { type: 'toggle' as const, id: 'run', label: 'Let the days pass', get: () => running, set: (v: boolean) => { running = v; } };
    if (view === 'venus') return [
      slide, run, venusRead,
      { type: 'readout', id: 'code', label: 'He told nobody, in code', value: () => 'To claim it first without giving it away, he sent a jumbled Latin sentence. Put in order, it reads: the mother of love copies the shapes of the Moon. The mother of love is Venus' },
      { type: 'readout', id: 'mean', label: 'Why it mattered', value: () => 'If Venus always stayed between us and the Sun, as the old scheme had it, we could never see it more than about half lit. He saw it almost full. See the last view for why' },
      blur, truth('Venus is shown as it stood on each date, magnified more than his telescope could. The blur is a guess'),
    ];
    return [
      { type: 'choice', id: 'scheme', label: 'Whose scheme', options: [{ value: 'sun', label: 'Copernicus: all go round the Sun' }, { value: 'earth', label: 'Ptolemy: all go round the Earth' }], get: () => scheme, set: (v) => { scheme = v as Scheme; } },
      slide, run, venusRead,
      { type: 'readout', id: 'say', label: 'What it predicts', value: () => (scheme === 'sun' ? 'Venus goes behind the Sun, where we see it nearly full and small, and then comes between us, a big thin crescent. That is just what he saw' : 'Venus circles a point that always lies between us and the Sun. Its lit side is always turned mostly away, so it could never look full. He saw it nearly full, so this can’t be right') },
      { type: 'readout', id: 'fair', label: 'Did that settle it?', value: () => 'Not quite. Tycho Brahe had a third scheme: the planets go round the Sun, and the Sun goes round the Earth. It gives the same shapes of Venus. Proof that the Earth itself moves took another century' },
      truth('Distances from the Sun are to scale, flattened onto one plane, and the balls are drawn far too big. Ptolemy’s circles are simplified. He gave no true distances, but he did put Venus nearer than the Sun'),
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'jupiter') { hours = Math.min(10, hours + dt * 0.8); if (hours >= 10) running = false; aim(app, true); }
      else if (view === 'venus') { day = Math.min(135, day + dt * 7); if (day >= 135) running = false; aim(app, true); }
      else if (view === 'plan') { day = (day + dt * 16) % 584; app.time(now()); }
    }
    const v = app.engine.view; if (glass() && v.mode === 'surface' && app.eyepieceMoved()) v.fov = fov(app);
    if (view === 'plan') {
      const p = plan(), spin = { pole: [0, 1, 0] as Vec3, prime: [1, 0, 0] as Vec3 };
      app.engine.stage.balls = [{ id: 'sun', pos: p.sun, r: 0.2, spin, sun: [9, 9, 9] }, { id: 'earth', pos: p.earth, r: 0.12, spin, sun: p.sun, ambient: 0.06 }, { id: 'venus', pos: p.venus, r: 0.12, spin, sun: p.sun, ambient: 0.03 }];
    }
    const key = `${view}/${night}/${hours.toFixed(1)}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    // Close pairs would hide each other's names, so take turns above and below.
    if (view === 'jupiter' && names) return [...moonsAt(now())].filter((m) => !m.lost).sort((a, b) => a.east - b.east).map((m, i) => ({ key: `gl-${m.id}`, text: BODY[m.id].name, dir: sub(f.pos.get(m.id)!, f.eye), kind: 'place', priority: 110 - i, offset: [12, -34, 46, -68][i]! }));
    if (view !== 'plan') return [];
    const p = plan(), tag = (key: string, text: string, at: Vec3): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset: len(at) < 0.01 && key === 'gl-s' ? 24 : 18 });
    return [tag('gl-s', 'Sun', p.sun), tag('gl-e', 'Earth', p.earth), tag('gl-v', `Venus, ${Math.round(lit(now(), scheme) * 100)}% lit`, p.venus)];
  },
};
