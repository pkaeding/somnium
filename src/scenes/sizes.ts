import { LINEUP, LINEUP_AT, LINEUP_FOV, lineupAt, lineupShot } from '../core/lineup';
import { KM_PER_AU, kmToAu } from '../core/units';
import { add, len, sub } from '../core/vec';
import { lineupPos } from '../render/lineup';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const ROW = 'The line-up';
/** Where we are along the row, and where we are heading. */
let at = 0;
let goal = 0;
const index = (name: string) => LINEUP.findIndex((x) => x.name === name);
const nearest = () => Math.round(at);

const inRow = (app: App): boolean => {
  const v = app.engine.view;
  return v.mode === 'orbit' && v.target.kind === 'point' && v.target.name === ROW;
};
const room = ({ engine: { width, height } }: App) => Math.max(0.4, (width > 900 ? width - 600 : width) / height);
function frame(app: App) {
  const { x, dist } = lineupShot(at, room(app));
  return { target: { kind: 'point' as const, name: ROW, pos: add(LINEUP_AT, [kmToAu(x), 0, 0]), min: kmToAu(LINEUP[nearest()]!.radiusKm) * 0.5 }, dist: kmToAu(dist) };
}
function show(app: App, i: number, instant: boolean): void {
  goal = i;
  if (inRow(app) && !instant) return;
  at = i;
  app.go({ mode: 'orbit', ...frame(app), yaw: -Math.PI / 2, pitch: 0.06, fov: LINEUP_FOV }, instant);
}
const step = (app: App, n: number) => {
  goal = Math.min(LINEUP.length - 1, Math.max(0, Math.round(goal) + n));
  if (!inRow(app)) show(app, goal, false);
};
const round = (x: number) => Number(x.toPrecision(2)).toLocaleString('en-GB', { maximumSignificantDigits: 2 });
const wide = (km: number) => (km >= 1e9 ? `${round(km / 1e9)} billion km` : km >= 1e6 ? `${round(km / 1e6)} million km` : `${round(km)} km`);

export const sizes: SceneDef = {
  id: 'sizes', q: null, title: 'How big is big?', question: 'How do planets, stars and black holes compare in size?',
  answer: [
    'Each step is bigger than the last. Earth is a speck beside the Sun, the Sun is a speck beside Betelgeuse, and the largest black holes make every star look small.',
    'Everything in the row is drawn at one scale; only the gaps between things are made up. Sizes are rounded. Giant stars have no sharp edge and their distances are uncertain, so theirs could be off by a tenth or more.',
    'Light cannot leave a black hole, so here the black ball is the hole itself. The glow round it is added so you can see where it is, and the bending of light is left out.',
  ],
  setup(app) {
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, only: [], deepSky: false, limitMag: 5 });
    app.engine.lineup.visible = true;
    at = goal = index('Earth');
  },
  views: [
    { id: 'earth', label: 'Earth', go: (a, i) => show(a, index('Earth'), i) },
    { id: 'sun', label: 'The Sun', go: (a, i) => show(a, index('Sun'), i) },
    { id: 'betelgeuse', label: 'Betelgeuse', go: (a, i) => show(a, index('Betelgeuse'), i) },
    { id: 'biggest', label: 'The biggest', go: (a, i) => show(a, LINEUP.length - 1, i) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'size', label: 'Zoom out', min: 0, max: LINEUP.length - 1, step: 0.01, get: () => at, set: (v) => { goal = at = v; if (!inRow(app)) show(app, v, false); else place(app); }, format: () => LINEUP[nearest()]!.name },
    { type: 'buttons', id: 'step', label: '', actions: [{ id: 'smaller', label: 'Smaller', run: () => step(app, -1) }, { id: 'bigger', label: 'Bigger', run: () => step(app, 1) }] },
    { type: 'readout', id: 'width', label: 'Width', value: () => {
      const { radiusKm: r, name } = LINEUP[nearest()]!;
      const e = r / LINEUP[index('Earth')]!.radiusKm;
      return `${wide(r * 2)}${name === 'Earth' ? '' : e > 1 ? `, or ${round(e)} Earths side by side` : `. Earth is ${round(1 / e)} times as wide`}`;
    } },
    { type: 'readout', id: 'text', label: 'What it is', value: () => LINEUP[nearest()]!.text },
  ],
  tick(app, f) {
    const v = app.engine.view;
    if (!inRow(app) || v.mode !== 'orbit' || v.target.kind !== 'point') return;
    if (at === goal) {
      // Opened from a link: work out where in the row it points.
      if (Math.abs(v.target.pos[0] - frame(app).target.pos[0]) > v.dist * 0.02 + 1e-8) {
        at = goal = lineupAt(v.target.pos[0] * KM_PER_AU, room(app));
        app.refresh();
      }
      return;
    }
    const d = goal - at;
    // Steady over long hauls, easing in at the end.
    const move = Math.sign(d) * Math.min(Math.abs(d), Math.max(0.02, Math.min(3, Math.abs(d) * 3)) * f.dt);
    at = Math.abs(d) < 0.002 ? goal : at + move;
    place(app);
    app.refresh();
  },
  labels: (app, f) => LINEUP.flatMap((it, i) => {
    const dir = sub(lineupPos(i), f.eye);
    const px = Math.asin(Math.min(1, kmToAu(it.radiusKm) / len(dir))) / f.radPerPx;
    if (px < 1.5 || i > at + 1.5) return [];
    return [{ key: `size-${i}`, text: it.name, dir, kind: 'body' as const, priority: 80 + i, offset: Math.min(px, f.height * 0.36) + 6, onPick: () => { goal = i; if (!inRow(app)) show(app, i, false); } }];
  }),
};
/** Keep whatever angle the viewer has turned to. */
function place(app: App): void {
  const v = app.engine.view;
  if (v.mode === 'orbit') Object.assign(v, frame(app));
}
