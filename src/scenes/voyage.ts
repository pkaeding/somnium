import { along, CRAFT, LIGHT, PLACES, trip, yearsTo } from '../core/voyage';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const A = -1.3, B = 1.3, HIGH = 0.45, NEAR = PLACES[0].ly, LANES = [0.9, 0.35, -0.2, -0.75], SHADE = ['#ff9a6b', '#f0c15a', '#8ff0b0', '#ffffff'];
let view = 'push';
let goal: (typeof PLACES)[number] = PLACES[0];
let push = 1;
let u = 0;
let years = 0;
let running = true;
let last = 0;
let drawn = '';
const x = (k: number) => A + (B - A) * Math.max(0, Math.min(1, k));
const n = (v: number, d = 2): string => (v >= 1e6 ? `${Number((v / 1e6).toPrecision(d)).toLocaleString('en-US')} million` : Number(v.toPrecision(d)).toLocaleString('en-US'));
const gone = () => (years <= 0 ? 0 : 10 ** years);
const whole = () => trip(goal.ly, push);
function speed(): string {
  const { top, short } = whole(); if (top < 0.999) return `${n(top * 100, 3)}% of the speed of light`;
  const slow = short * LIGHT * 1000; return `Only ${slow > 1000 ? `${n(slow / 1000)} km` : slow > 1 ? `${n(slow)} metres` : `${n(slow * 1000)} millimetres`} a second slower than light`;
}
function bars(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, t = whole(), p = along(goal.ly, push, u), L = 66;
  ([['On Earth', p.earth, '#8fb8ff'], ['On board', p.ship, '#f0c15a']] as const).forEach(([name, v, c], i) => { const y = h * (0.27 + 0.46 * i); g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText(name, 0, y); g.fillStyle = c; g.fillRect(L, y - 7, Math.max(2, (v / t.earth) * (w - L - 130)), 14); g.fillStyle = '#ece6d8'; g.fillText(`${v < 100 ? v.toFixed(1) : n(v)} years`, L + Math.max(2, (v / t.earth) * (w - L - 130)) + 8, y); });
}

export const voyage: SceneDef = {
  id: 'could-we-reach-the-stars', q: null, title: 'Could we reach the stars?', question: 'How far could you travel in one lifetime?',
  answer: [
    'In principle, across the universe. The faster you go, the slower time runs for you. Einstein worked this out in 1905, and it is called time dilation. A ship that kept on speeding up could reach the Andromeda galaxy while you were still alive to see it.',
    'But only for you. On Earth two and a half million years would have gone by. There would be nobody to come home to.',
    'And no such ship can be built with anything we know. The fastest thing we have sent out of the solar system would need some 75,000 years to reach even the nearest star.',
  ],
  perView: true,
  setup(app) {
    view = 'push'; goal = PLACES[0]; push = 1; u = 0; years = 0; running = true; drawn = '';
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 5 });
    const L = app.engine.lines;
    L.set('vy-way', { space: 'world', color: '#ece6d8', width: 1.2, alpha: 0.4, dashes: 60, pts: () => (view === 'push' ? [onStage([A, HIGH, 0]), onStage([B, HIGH, 0])] : []) });
    L.set('vy-done', { space: 'world', color: '#f0c15a', width: 2.5, alpha: 0.9, pts: () => (view === 'push' ? [onStage([A, HIGH, 0]), onStage([x(along(goal.ly, push, u).way), HIGH, 0])] : []) });
    LANES.forEach((y, i) => {
      L.set(`vy-l${i}`, { space: 'world', color: '#ece6d8', width: 1, alpha: 0.3, dashes: 60, pts: () => (view === 'race' ? [onStage([A, y, 0]), onStage([B, y, 0])] : []) });
      L.set(`vy-g${i}`, { space: 'world', color: SHADE[i]!, width: 2.5, alpha: 0.9, pts: () => (view === 'race' ? [onStage([A, y, 0]), onStage([x(gone() / yearsTo(NEAR, CRAFT[i]!.kms)), y, 0])] : []) });
    });
  },
  views: ([['push', 'A ship that never stops pushing'], ['race', 'With what we have']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; u = 0; years = 0; drawn = ''; running = true; if (id === 'race') a.chart(null);
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The way there', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
  } })),
  controls: (app) => (view === 'push' ? [
    { type: 'choice', id: 'goal', label: 'Go to', options: PLACES.map(({ value, label }) => ({ value, label })), get: () => goal.value, set: (v) => { goal = PLACES.find((p) => p.value === v)!; u = 0; app.refresh(); } },
    { type: 'slider', id: 'push', label: 'Push as hard as', min: 0.1, max: 2, step: 0.1, get: () => push, set: (v) => { push = v; u = 0; }, format: (v) => (v === 1 ? 'Your weight on Earth' : `${v.toFixed(1)} times your weight on Earth`) },
    { type: 'readout', id: 'ship', label: 'You will be', value: () => `${n(whole().ship)} years older when you get there` },
    { type: 'readout', id: 'earth', label: 'On Earth', value: () => `${n(whole().earth, goal.ly > 1e4 ? 3 : 2)} years will have passed` },
    { type: 'readout', id: 'top', label: 'Fastest, half way', value: () => speed() },
    { type: 'toggle', id: 'run', label: 'Fly', get: () => running, set: (v) => { running = v; if (v && u >= 1) u = 0; } },
    { type: 'readout', id: 'fuel', label: 'The catch', value: () => { const f = whole().fuel; return `Fuel. Even with the best engine that nature allows, turning fuel wholly into light, the ship would have to start out ${f > 1e12 ? 'over a trillion' : n(f)} times as heavy as it arrives. Nobody knows how to build such an engine`; } },
    { type: 'readout', id: 'real', label: 'Does time really slow down?', value: () => 'Yes. It has been measured with clocks on aircraft, and satellite navigation has to allow for it. On board you would notice nothing odd, but the way ahead would seem to have shrunk' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The times come from Einstein’s own formulas, speeding up for the first half and slowing down for the second. The trip leaves out dust, which would hit like a storm of bullets at such speeds. For the picture every trip takes ten seconds' },
  ] : [
    { type: 'slider', id: 'years', label: 'Years since we set out', min: 0, max: 5, step: 0.01, get: () => years, set: (v) => { years = v; running = false; }, format: () => (gone() ? n(gone()) : '0') },
    { type: 'toggle', id: 'run', label: 'Let the years run', get: () => running, set: (v) => { running = v; if (v && years >= 5) years = 0; } },
    { type: 'readout', id: 'times', label: 'To the nearest star', value: () => CRAFT.map((c) => `${c.name}: ${n(yearsTo(NEAR, c.kms))} years`).join('. ') },
    { type: 'readout', id: 'sail', label: 'The sail', value: () => 'A plan called Breakthrough Starshot: chips weighing a few grams, on sails a few metres wide, blown to a fifth of the speed of light by a huge bank of lasers. Nobody has built one, and they couldn’t stop when they got there' },
    { type: 'readout', id: 'wait', label: 'Better to wait?', value: () => 'If ships keep getting faster, one that leaves later may overtake you on the way. So when should you go? Nobody has a good answer' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Each goes at a steady speed, straight for Proxima. Voyager is not heading there, and the Parker probe goes that fast only as it swings past the Sun. The years run faster and faster, or we would be here all night' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = running && !app.engine.travelling;
    if (view === 'push') {
      if (go) u = Math.min(1, u + dt / 10);
      const p = along(goal.ly, push, u);
      app.engine.marks.marks = [{ pos: onStage([A, HIGH, 0]), color: '#fff2c0', px: 36 }, { pos: onStage([B, HIGH, 0]), color: goal.ly > 1e4 ? '#cfd8ff' : '#ff8a5a', px: goal.ly > 1e4 ? 70 : 36 }, { pos: onStage([x(p.way), HIGH, 0]), color: '#8ff0ff', px: 24 }];
      const key = `${goal.value}/${push}/${u.toFixed(3)}`; if (key !== drawn) { drawn = key; app.chart({ title: 'Years gone by', alt: `${n(p.earth)} years on Earth, ${n(p.ship)} years on board`, height: 110, lift: true, draw: bars }); }
      return;
    }
    if (go) { years = Math.min(5, years + dt * 0.4); if (years >= 5) running = false; }
    const m: Mark[] = LANES.flatMap((y, i) => [{ pos: onStage([B, y, 0]), color: '#ff8a5a', px: 24 }, { pos: onStage([x(gone() / yearsTo(NEAR, CRAFT[i]!.kms)), y, 0]), color: SHADE[i]!, px: 20 }]); app.engine.marks.marks = m;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'push') return [tag('vy-a', 'The Sun', [A + 0.05, HIGH, 0], 24), tag('vy-b', goal.value === 'proxima' ? 'Proxima' : goal.value === 'trappist' ? 'TRAPPIST-1' : goal.value === 'centre' ? 'The middle' : 'Andromeda', [B - 0.12, HIGH, 0], 28)];
    return CRAFT.map((c, i) => tag(`vy-n${i}`, c.name, [-0.55, LANES[i]!, 0], -16));
  },
};
