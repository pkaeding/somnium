import { build, EMPTY, gain, left, SATURN5, shape, SHIP } from '../core/rocket';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const FOOT = -1.4, ROOM = 2.75, FUEL = 14, BURN = 3.2;
const GOALS = [{ value: 'hop', label: 'The edge of space, and back', v: 2 }, { value: 'orbit', label: 'Round the Earth', v: 9.4 }, { value: 'moon', label: 'Off to the Moon', v: 12.5 }] as const;
const JETS = [{ value: 'oil', label: 'Kerosene', v: 3 }, { value: 'gas', label: 'Liquid hydrogen', v: 4.2 }] as const;
let view = 'build';
let load = 0;
let goal: string = 'orbit';
let jet: string = 'oil';
let stages = 1;
let gone = 0;
/** Seconds into the burn now going on; below nothing means coasting. */
let burn = -1;
let last = 0;
const tonnes = () => 10 ** load;
const need = () => GOALS.find((g) => g.value === goal)!.v;
const made = () => build(tonnes(), need(), JETS.find((j) => j.value === jet)!.v, stages);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
interface Piece { y: number; h: number; r: number; full: number; drift: number }
/** The parts to draw, bottom first, in stage units, with how full each tank is. */
function pieces(): { list: Piece[]; scale: number } {
  if (view === 'saturn') {
    const s = ROOM / (SATURN5.reduce((a, p) => a + p.h, 0) + SHIP.h), list: Piece[] = []; let y = FOOT;
    SATURN5.forEach((p, i) => { list.push({ y, h: p.h * s, r: p.r * s, full: i < gone ? 0 : i === gone && burn >= 0 ? 1 - Math.min(1, burn / BURN) : 1, drift: i < gone ? 1 : 0 }); y += p.h * s; });
    list.push({ y, h: SHIP.h * s, r: SHIP.r * s, full: 0, drift: 0 }); return { list, scale: s };
  }
  const m = made(); // No size will do: one tower that goes on out of sight.
  if (!m) return { list: [{ y: FOOT, h: 9, r: 0.42, full: 1, drift: 0 }], scale: 0.02 };
  const sizes = [...m.map(shape), shape(Math.max(0.05, tonnes() * 2))], tall = sizes.reduce((a, p) => a + p.h, 0), s = Math.min(ROOM / tall, 0.085), list: Piece[] = []; let y = FOOT;
  sizes.forEach((p, i) => { list.push({ y, h: p.h * s, r: p.r * s, full: i < m.length ? 1 : 0, drift: 0 }); y += p.h * s; }); return { list, scale: s };
}
let now = pieces();
const outline = (p: Piece, tip: boolean): Vec3[] => (tip ? [[-p.r, p.y, 0], [-p.r, p.y + p.h * 0.45, 0], [0, p.y + p.h, 0], [p.r, p.y + p.h * 0.45, 0], [p.r, p.y, 0], [-p.r, p.y, 0]] : [[-p.r, p.y, 0], [-p.r, p.y + p.h, 0], [p.r, p.y + p.h, 0], [p.r, p.y, 0], [-p.r, p.y, 0]]);

export const rocket: SceneDef = {
  id: 'why-rockets-are-so-big', q: null, title: 'Why rockets are so big', question: 'Why does it take such a big rocket to lift so little?',
  answer: [
    'Because a rocket has to carry its fuel, and then carry more fuel to lift that fuel, and more again to lift that.',
    'Each bit of extra speed doesn’t add to the weight. It multiplies it. That rule is the rocket equation, which Konstantin Tsiolkovsky published in 1903. To reach orbit, a rocket on the ground must be nearly all fuel, with a few per cent for the thing you want to send.',
    'The trick is to throw parts of it away. An empty tank is dead weight, so the rocket drops it and goes on with a smaller one. Each part is called a stage. Try reaching orbit in one piece.',
  ],
  perView: true,
  setup(app) {
    view = 'build'; load = 0; goal = 'orbit'; jet = 'oil'; stages = 1; gone = 0; burn = -1; now = pieces();
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    for (let i = 0; i < 5; i++) {
      L.set(`rk-o${i}`, { space: 'world', color: '#ece6d8', width: 2, alpha: 0.95, pts: () => { const p = now.list[i]; return p && !p.drift ? outline(p, i > 0 && i === now.list.length - 1).map(onStage) : []; } });
      for (let k = 0; k < FUEL; k++) L.set(`rk-f${i}-${k}`, { space: 'world', color: '#f0a04a', width: 3, alpha: 0.6, pts: () => { const p = now.list[i], u = (k + 0.5) / FUEL; return p && !p.drift && p.full > u ? [onStage([-p.r * 0.86, p.y + p.h * u, 0]), onStage([p.r * 0.86, p.y + p.h * u, 0])] : []; } });
    }
    // A house, for size.
    L.set('rk-house', { space: 'world', color: '#8fb8ff', width: 1.8, alpha: 0.95, pts: () => { const s = now.scale, x = -0.95; if (!now.list.length || gone) return []; return ([[-4, 0], [-4, 5], [0, 8], [4, 5], [4, 0], [-4, 0]] as const).map(([a, b]) => onStage([x + a * s, FOOT + b * s, 0])); } });
    L.set('rk-ground', { space: 'world', color: '#7fb48a', width: 2.5, alpha: 0.7, pts: () => (gone ? [] : [onStage([-1.35, FOOT, 0]), onStage([1.35, FOOT, 0])]) });
  },
  views: ([['build', 'Build one'], ['saturn', 'The Moon rocket']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; gone = 0; burn = -1; now = pieces();
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The rocket', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'build' ? [
    { type: 'choice', id: 'goal', label: 'Go to', options: GOALS.map(({ value, label }) => ({ value, label })), get: () => goal, set: (v) => { goal = v; } },
    { type: 'slider', id: 'stages', label: 'Build it in', min: 1, max: 4, step: 1, get: () => stages, set: (v) => { stages = v; }, format: (v) => (v === 1 ? 'One piece' : `${v} pieces, dropped one by one`) },
    { type: 'choice', id: 'jet', label: 'Burn', options: JETS.map(({ value, label }) => ({ value, label })), get: () => jet, set: (v) => { jet = v; } },
    { type: 'slider', id: 'load', label: 'Send up', min: -1, max: 2, step: 0.05, get: () => load, set: (v) => { load = v; }, format: () => { const t = tonnes(); return t < 1 ? `${n(t * 1000)} kg` : n(t) === '1' ? '1 tonne' : `${n(t)} tonnes`; } },
    { type: 'readout', id: 'size', label: 'The rocket', value: () => { const m = made(); if (!m) return 'Can’t be done. However big you build it, its own empty tanks are too heavy. Build it in more pieces, or burn something better'; const all = m.reduce((a, b) => a + b, tonnes()); return `Weighs ${n(all)} tonnes: ${n(all / tonnes())} times what it carries`; } },
    { type: 'readout', id: 'share', label: 'Out of every 100 kg on the ground', value: () => { const m = made(); if (!m) return 'Nothing gets there'; const s = m.reduce((a, b) => a + b, 0), all = s + tonnes(); return `${n((100 * s * (1 - EMPTY)) / all, 3)} kg is fuel, ${n((100 * s * EMPTY) / all)} kg is rocket, and ${n((100 * tonnes()) / all)} kg is what you are sending`; } },
    { type: 'readout', id: 'who', label: 'Who worked it out?', value: () => 'Konstantin Tsiolkovsky, a Russian schoolteacher, in 1903. No rocket had been anywhere near space, and he never built one' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sum is the real one. It gives every stage the same work, takes empty tanks and engines as 8% of each stage, and allows for air and for the pull of the Earth on the way up. The drawn shape is only a guess from the weight' },
  ] : [
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'burn', label: 'Burn the next stage', run: () => { if (burn < 0 && gone < 3) { burn = 0; app.refresh(); } } }, { id: 'reset', label: 'Back to the pad', run: () => { gone = 0; burn = -1; app.refresh(); } }] },
    { type: 'readout', id: 'weight', label: 'It weighs', value: () => `${n(left(gone), 3)} tonnes${gone === 0 ? ' on the pad, as much as seven big jumbo jets' : `. That is ${n((100 * left(gone)) / left(0))}% of what left the ground`}` },
    { type: 'readout', id: 'speed', label: 'Speed gained so far', value: () => { let v = 0; for (let i = 0; i < gone; i++) v += gain(i); return v ? `${v.toFixed(1)} km every second, some of it spent fighting the air and the Earth’s pull` : 'None yet'; } },
    { type: 'readout', id: 'stage', label: 'What happened', value: () => (burn >= 0 ? `${SATURN5[gone]!.name} burning` : ['Ready. The first stage is as heavy as all the rest three times over', 'The first stage is gone, after two and a half minutes. Most of the weight went with it', 'The second stage is gone. Almost in orbit', 'The third stage has thrown the ship toward the Moon. This last piece is all that goes there'][gone]!) },
    { type: 'readout', id: 'tall', label: 'How tall', value: () => '111 metres, a little taller than Big Ben’s tower. What came home was the very tip: a cone about 3 metres high' },
    { type: 'readout', id: 'better', label: 'Is there a better way?', value: () => 'Land the big pieces and use them again. That doesn’t make a rocket smaller, but it makes it much cheaper' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Weights and sizes are the Saturn V’s own. Each burn is squeezed into three seconds. The speeds use the first engines’ push at sea level; they did somewhat better in thin air. The third stage really burned twice' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (burn >= 0 && !app.engine.travelling) { burn += dt; if (burn >= BURN) { burn = -1; gone++; app.refresh(); } }
    now = pieces();
    const p = now.list[gone]; app.engine.marks.marks = burn >= 0 && p ? [{ pos: onStage([0, p.y - 0.05, 0]), color: '#ffb45a', px: 90 + 14 * Math.sin(f.t * 23) }, { pos: onStage([0, p.y - 0.2, 0]), color: '#ff7a3a', px: 70 + 10 * Math.sin(f.t * 31) }] : [];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'build' && !made()) return [tag('rk-no', 'No size is big enough', [0, 0, 0]), tag('rk-h', 'A house', [-0.95, FOOT, 0], 16)];
    const top = now.list.at(-1)!, out = [tag('rk-top', view === 'saturn' ? 'The Moon ship' : 'What you are sending', [0, top.y + top.h, 0], -16)];
    if (!gone) out.push(tag('rk-h', 'A house', [-0.95, FOOT, 0], 16));
    if (view === 'saturn') SATURN5.forEach((s, i) => { const p = now.list[i]!; if (i >= gone) out.push(tag(`rk-s${i}`, s.name, [1, p.y + p.h / 2, 0])); });
    return out;
  },
};
