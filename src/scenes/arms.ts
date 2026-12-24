import { between, EDGE, lap, painted, place, scatter, SUN, turn, type Stars } from '../core/arms';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const COUNT = { low: 5000, medium: 9000, high: 15000 } as const, K = 1.62 / EDGE, HOT = 1.75;
let view = 'paint';
let pull = 0.12;
let time = 0;
let running = true;
let last = 0;
let stars: Stars = scatter(1, 1);
let sets: Motes[] = [];
const spot = (r: number, a: number): Vec3 => [r * K * Math.cos(a), 0, -r * K * Math.sin(a)];
const me = () => (view === 'paint' ? { r: SUN, a: turn(SUN) * time, crowd: 1 } : place(SUN, 1, time, pull));
const n = (v: number, k = 2) => Number(v.toPrecision(k)).toLocaleString('en-US');
const fresh = (app: App) => { const c = COUNT[app.engine.quality]; time = 0; stars = view === 'paint' ? painted(c, 5) : scatter(c, 6); sets = [{ at: new Float32Array(3 * c), color: '#ffd9a0', px: 4.5, alpha: 0.5, count: 0 }, { at: new Float32Array(3 * c), color: '#8fc4ff', px: 7, alpha: 0.75, count: 0 }]; app.engine.motes.sets = sets; };

export const arms: SceneDef = {
  id: 'why-galaxies-have-arms', q: null, title: 'Why galaxies have arms', question: 'What are the arms of a spiral galaxy?',
  answer: [
    'Traffic jams. The stars in an arm are not the same ones for long. They drive in, slow down and crowd together for a while, and drive out on the other side. The jam stays. Astronomers call it a density wave.',
    'They can’t be fixed strings of stars. Outer stars take far longer to go round than inner ones, so any string would soon be wound up like thread on a reel. Try it.',
    'Gas gets squeezed in the jam too, and squeezed gas makes new stars. The biggest and bluest of them burn out before they can leave. That is why the arms shine blue.',
  ],
  perView: true,
  setup(app) { view = 'paint'; pull = 0.12; running = true; fresh(app); app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); },
  views: ([['paint', 'Paint some arms on'], ['wave', 'A traffic jam of stars']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; fresh(a);
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The galaxy', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 1.1, fov: 45 }, i);
  } })),
  controls: (app) => [
    { type: 'readout', id: 'time', label: 'Gone by', value: () => `${n(time, 3)} million years. A star as far out as the Sun has been round ${(time / lap(SUN)).toFixed(1)} times` },
    { type: 'toggle', id: 'run', label: 'Let it turn', get: () => running, set: (v) => { running = v; } },
    ...(view === 'paint' ? [
      { type: 'buttons' as const, id: 'do', label: '', actions: [{ id: 'again', label: 'Paint them again', run: () => { fresh(app); app.refresh(); } }] },
      { type: 'readout' as const, id: 'wound', label: 'The arms', value: () => { const w = (time * (turn(10) - turn(EDGE))) / (2 * Math.PI); return w < 0.3 ? 'Straight, for now' : w < 2 ? 'Look like a real spiral. That is the trap' : w < 5 ? 'Wound up tight already' : 'Gone: wound into a smooth disc'; } },
      { type: 'readout' as const, id: 'old', label: 'Why that can’t be right', value: () => 'The Milky Way is over ten billion years old, and has turned more than forty times out here. Painted arms last for one or two turns. Yet most big galaxies with discs have arms, so something must keep making them' },
      { type: 'readout' as const, id: 'speed', label: 'Don’t inner stars go faster?', value: () => 'No, nearly all go at about the same speed, some 230 km a second. The inner ones just have a shorter way round. That is a riddle of its own: see “What is dark matter?”' },
    ] : [
      { type: 'slider' as const, id: 'pull', label: 'How strong the jam is', min: 0, max: 0.15, step: 0.005, get: () => pull, set: (v: number) => { pull = v; }, format: (v: number) => (v === 0 ? 'None: a smooth disc' : v < 0.06 ? 'Weak' : v < 0.11 ? 'Middling' : 'Strong') },
      { type: 'readout' as const, id: 'star', label: 'The ringed star is', value: () => { const c = me().crowd; return pull === 0 ? 'In a smooth crowd' : c > 1.4 ? 'In an arm, in the thick of it' : c > 0.85 ? 'At the edge of an arm' : 'Between two arms'; } },
      { type: 'readout' as const, id: 'next', label: 'From one arm to the next', value: () => `About ${n(between(SUN))} million years, for a star as far out as the Sun. The arms go round too, only slower` },
      { type: 'readout' as const, id: 'who', label: 'Who thought of it?', value: () => 'C. C. Lin and Frank Shu, in the 1960s. The pull of the crowd itself slows the stars and gathers more. Whether one jam can last for ages, or jams keep forming and fading, is still argued over' },
      { type: 'readout' as const, id: 'us', label: 'Where are we?', value: () => 'On a small arm, the Orion Spur, between two bigger ones. The Milky Way has a bar of stars through its middle too, as about two in three spirals do' },
    ]),
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'paint' ? 'Each star goes round at the true pace for its distance. The paths are plain circles, and only two arms are painted' : 'The stars follow slightly oval paths, each turned a little from the next, which is the simplest way to draw such a jam. The jam’s own speed and its two arms are assumed. The pull that would keep it going is not worked out') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) time += dt * (view === 'paint' ? 45 : 22);
    const k = [0, 0]; for (let i = 0; i < stars.n; i++) { const r = stars.r[i]!, a = stars.a[i]!, p = view === 'paint' ? { r, a: a + turn(r) * time, crowd: 9 } : place(r, a, time, pull), s = p.crowd > HOT ? 1 : 0; sets[s]!.at.set(spot(p.r, p.a), 3 * k[s]!++); }
    sets.forEach((s, i) => (s.count = k[i]!));
    const m = me(); app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#ffe2b0', px: 110, alpha: 0.9 }, { pos: onStage(spot(m.r, m.a)), color: '#ff7a6b', px: 26, ring: true }];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling) return []; const m = me(); return [{ key: 'ar-m', text: 'One star', dir: sub(onStage(spot(m.r, m.a)), f.eye), kind: 'place', priority: 110, offset: 20 }]; },
};
