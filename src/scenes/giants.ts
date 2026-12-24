import { AU_KM, BIGS, flight, look, ROW, SUN_KM, swallows } from '../core/giants';
import { kelvinToRgb } from '../core/stars';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const FILL = 1.05;
let step = 2;
let goal = 2;
let last = 0;
let time = 0;
const near = () => BIGS[Math.round(step)]!;
const n = (v: number, d = 2): string => { for (const [m, s] of [[1e9, ' billion'], [1e6, ' million']] as const) if (v >= m) return `${Number((v / m).toPrecision(d))}${s}`; return Number(v.toPrecision(d)).toLocaleString('en-US'); };

/** Deeper than by eye, so that cool and hot are easy to tell apart. */
const tint = (kelvin: number): [number, number, number] => { const [r, g, b] = kelvinToRgb(kelvin); return [r ** 2, g ** 2, b ** 2]; };

export const giants: SceneDef = {
  id: 'how-big-can-stars-get', q: null, title: 'The biggest stars', question: 'How big can a star get?',
  answer: [
    'So big that, put where the Sun is, it would swallow the Earth, Mars and Jupiter. The widest stars we know are more than a thousand times as wide as the Sun.',
    'These are red supergiants: heavy stars near the end of their lives, puffed up and cool outside. They are mostly thin glowing gas. Much of Betelgeuse is thinner than the air you breathe.',
    'Wide does not mean heavy. The heaviest star known, R136a1, weighs about 200 Suns but is only some 40 times as wide. Any heavier, and a star’s own light would blow it apart. That is called the Eddington limit.',
  ],
  setup(app) { step = goal = 2; time = 0; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); },
  views: [{ id: 'row', label: 'Walk along the row', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'slider', id: 'step', label: 'Look at', min: 0, max: BIGS.length - 1, step: 0.01, get: () => step, set: (v) => { step = goal = v; }, format: () => near().name },
    { type: 'buttons', id: 'go', label: '', actions: [{ id: 'back', label: 'Smaller', run: () => { goal = Math.max(0, Math.round(goal) - 1); app.refresh(); } }, { id: 'next', label: 'Bigger', run: () => { goal = Math.min(BIGS.length - 1, Math.round(goal) + 1); app.refresh(); } }] },
    { type: 'readout', id: 'note', label: 'What it is', value: () => near().note },
    { type: 'readout', id: 'wide', label: 'From side to side', value: () => { const s = near().suns; return `${n(2 * s * SUN_KM)} km${s === 1 ? '' : s < 1 ? `, or ${n(s)} times the Sun` : `, or ${n(s, 3)} Suns in a row`}`; } },
    { type: 'readout', id: 'here', label: 'Put where the Sun is', value: () => { const s = near().suns, p = swallows(s); return p ? `It would reach past ${p}` : s <= 1.01 ? 'It would leave every planet in peace' : `It would come ${n((100 * s * SUN_KM) / (0.387 * AU_KM))}% of the way to Mercury`; } },
    { type: 'readout', id: 'fly', label: 'To fly round it in an airliner', value: () => { const d = flight(near().suns); return d < 3 ? `About ${Math.round(d * 24)} hours` : d < 700 ? `About ${n(d)} days` : `About ${n(d / 365.25)} years`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Sizes in the row are to scale, and so are the gaps. The sizes of the three biggest are unsure, by a tenth to a half. Real red supergiants are not smooth balls: they are lumpy, and fade away at the edge. Colours go with each star’s heat, but are stronger than by eye' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; time += dt;
    if (Math.abs(goal - step) > 0.002) step += Math.sign(goal - step) * Math.min(Math.abs(goal - step), dt * 0.55); else step = goal;
    const { at, suns } = look(step), k = FILL / suns, spin = { pole: [0, 1, 0] as Vec3, prime: [Math.cos(time * 0.05), 0, -Math.sin(time * 0.05)] as Vec3 };
    app.engine.stage.balls = BIGS.flatMap((b, i) => { const r = b.suns * k, x = (ROW[i]! - at) * k; return r < 0.004 || r > 400 ? [] : [{ id: b.kelvin ? 'sun' as const : 'earth' as const, pos: [x, 0, 0] as Vec3, r, spin, sun: [-30, 20, 60] as Vec3, ambient: 0.1, ...(b.kelvin ? { tint: tint(b.kelvin) } : {}) }]; });
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return []; const { at, suns } = look(step), k = FILL / suns; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return BIGS.flatMap((b, i) => { const r = b.suns * k, x = (ROW[i]! - at) * k; return r > 0.03 && r < 1.7 && Math.abs(x) < 2.4 ? [i === Math.round(step) ? tag(`gi-${i}`, b.name, [x, -r, 0], 18) : tag(`gi-${i}`, b.name.replace(' Centauri', ''), [x, r, 0], -16)] : []; });
  },
};
