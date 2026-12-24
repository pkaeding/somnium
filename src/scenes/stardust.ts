import { galToWorld, raDecToWorld } from '../core/frames';
import { starPos } from '../core/stars';
import { BLASTS, blastsBy, BUBBLE, bubbleRadius, familyAt, fullMoons, harm, inside, ironAt, LY, nearestFamily, OLDEST, sunAt } from '../core/stardust';
import { AU_PER_PC } from '../core/units';
import { len, scale, sub, type Vec3 } from '../core/vec';
import { FAMILIES } from '../data/bubble';
import { placeAt } from '../render/bubble';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { gal } from './galaxy';
import type { SceneDef } from './types';

let ago = OLDEST;
let running = true;
let fresh = false;
let far = 65;
let drawn = '';
/** The neighbourhood holds still on screen and the Sun moves through it, so this point is moved every frame. */
const HUB = { kind: 'point' as const, name: 'The bubble', pos: [0, 0, 0] as Vec3, min: 5 * AU_PER_PC };
const rehub = (past: boolean): void => { HUB.pos = placeAt(past ? [-35, -75, -30] : [-10, -40, -20], ago); };
const round = (n: number, step: number): string => (Math.round(n / step) * step).toLocaleString('en-US');
const when = (t: number): string => (t < 0.05 ? 'today' : `${t.toFixed(1)} million years ago`);
const past = (app: App): boolean => app.viewId === 'history';

const record = (app: App): void => app.chart({ title: 'Iron from exploding stars, on the floor of the Pacific', alt: 'Graph of iron-60 in a deep-sea crust over the last ten million years, with a tall peak about 2.4 million years ago and a smaller one about 6.2 million years ago', height: 190, lift: true,
  draw: (c) => drawRecord(c, { from: OLDEST, to: 0, cursor: ago, ticks: [15, 10, 5, 0], tick: (t) => (t === OLDEST ? `${t} million years ago` : t ? `${t}` : 'now'), rows: [
    { name: fresh ? 'Iron-60 when it fell' : 'Iron-60 left today', color: '#ff9e61', value: (t) => ironAt(t, fresh), say: (v) => `${v.toFixed(1)} per million billion` },
  ] }) });
const put = (app: App): void => {
  app.engine.bubble.ago = ago;
  rehub(past(app));
  // Redraw the graph only when the marker has moved a visible amount.
  const key = `${ago.toFixed(2)}${fresh}`;
  if (past(app) && key !== drawn) { drawn = key; record(app); }
};
const show = (app: App, bubble: boolean): void => {
  app.chart(null);
  drawn = '';
  // The galaxy behind is drawn for one place at a time, so leave it out while the view drifts.
  app.options({ galaxy: !past(app) });
  app.engine.bubble.visible = bubble;
  app.engine.neighbourhood.visible = !bubble;
  app.engine.neighbourhood.shellPc = bubble ? 0 : far / LY;
};
const danger = (app: App, instant: boolean): void => {
  ago = 0;
  show(app, false);
  app.go(gal({ kind: 'body', id: 'sun' }, Math.max(120, far * 3.4), 200, 28), instant);
};

/** Heavy stars near the end of their lives, by index in the catalogue. IK Pegasi has no name there. */
const NEXT = ['Spica', 'Betelgeuse', 'Antares', 'Adhara', 'Rigel'];
let candidates: { name: string; pos: Vec3; ly: number }[] | null = null;
function next(app: App): { name: string; pos: Vec3; ly: number }[] {
  candidates ??= [
    { name: 'IK Pegasi', pos: scale(raDecToWorld(321.611, 19.3756), (154 / LY) * AU_PER_PC), ly: 154 },
    ...NEXT.map((name) => {
      const p = starPos(app.engine.catalog, app.engine.meta.named.find((s) => s.name === name)!.index);
      return { name, pos: scale(p, AU_PER_PC), ly: len(p) * LY };
    }),
  ].sort((a, b) => a.ly - b.ly);
  return candidates;
}
const HARM = {
  severe: 'Very bad. Its rays could strip away much of the ozone layer, which shields us from the Sun’s ultraviolet',
  maybe: 'Dangerous, perhaps. Studies put the edge of real danger somewhere between 25 and 65 light-years',
  mild: 'Probably no disaster. More cosmic rays for thousands of years, and some of its dust could fall on us',
  none: 'A wonderful sight, and nothing worse',
} as const;
const bright = (pc: number): string => {
  const m = fullMoons(pc);
  return m >= 1.5 ? `About ${Number(m.toPrecision(1)).toLocaleString('en-US')} times as bright as the full Moon` : m > 0.7 ? 'About as bright as the full Moon' : `About 1/${Math.round(1 / m)} as bright as the full Moon, all in one point`;
};

export const stardust: SceneDef = {
  id: 'stardust', q: null, title: 'Exploded stars', question: 'Has an exploding star ever touched Earth?',
  answer: [
    'Yes, more than once. There is iron on the floor of the Pacific that was made in stars and thrown out when they exploded as supernovae. It is a special kind, iron-60, that fades away in a few million years, so none is left from when Earth formed. What we find must have arrived since.',
    'It lies in layers about 2 to 3 million and 6 to 7 million years old. The stars were probably 150 to 500 light-years away: close enough to dust us, too far to do us clear harm.',
    'We live inside the hole that such stars made. Over the last 14 million years about 15 of them blew a bubble in the thin gas between the stars, a thousand light-years across. It is called the Local Bubble. The Sun did not start there. It drifted in about 5 million years ago.',
    'The push of the bubble also makes stars. Nearly all the places near us where stars are being born lie on its edge.',
  ],
  setup(app) {
    ago = OLDEST; running = true; fresh = false; far = 65;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, deepSky: false, limitMag: 5 });
    app.engine.lines.set('sun-path', { space: 'world', color: '#f0c15a', width: 2, alpha: 0.7, trail: true,
      pts: () => (past(app) && ago < OLDEST - 0.1 ? Array.from({ length: 24 }, (_, i) => placeAt(sunAt(OLDEST + ((ago - OLDEST) * i) / 23), ago)) : []) });
  },
  views: [
    { id: 'history', label: 'The last 15 million years', go: (a, i) => { show(a, true); ago = OLDEST; running = true; put(a); a.go(gal(HUB, 2300, 327, 38), i); } },
    { id: 'now', label: 'The bubble today', go: (a, i) => { show(a, true); ago = 0; running = false; put(a); a.go(gal(HUB, 1900, 215, 24), i); } },
    { id: 'danger', label: 'How close is too close?', go: danger },
  ],
  controls: (app) => [
    { type: 'slider', id: 'ago', label: 'Time', min: 0, max: 1, step: 0.002, get: () => 1 - ago / OLDEST, set: (v) => { if (!past(app)) app.showView('history'); running = false; ago = OLDEST * (1 - v); put(app); }, format: (v) => when(OLDEST * (1 - v)) },
    { type: 'toggle', id: 'play', label: 'Play', get: () => running && past(app), set: (v) => { if (!past(app)) app.showView('history'); else if (v && ago <= 0) ago = OLDEST; running = v; } },
    { type: 'readout', id: 'count', label: 'Stars exploded so far', value: () => (blastsBy(ago) ? `About ${blastsBy(ago)}` : 'None yet') },
    { type: 'readout', id: 'size', label: 'The bubble', value: () => (ago >= BUBBLE.born ? 'Not begun' : `About ${round(2 * bubbleRadius(ago) * LY, 50)} light-years across. The Sun is ${inside(ago) ? 'inside' : 'still outside'}`) },
    { type: 'readout', id: 'dist', label: 'From us to the exploding family', value: () => `About ${round(nearestFamily(ago) * LY, 50)} light-years` },
    { type: 'toggle', id: 'fresh', label: 'Undo the fading of the iron', get: () => fresh, set: (v) => { fresh = v; if (past(app)) put(app); else app.showView('history'); } },
    { type: 'slider', id: 'far', label: 'If a star exploded this far away', min: 10, max: 700, step: 5, get: () => far, set: (v) => { far = v; if (app.viewId !== 'danger') app.showView('danger'); else danger(app, true); }, format: (v) => `${v} light-years` },
    { type: 'readout', id: 'harm', label: 'What it would do', value: () => HARM[harm(far / LY)] },
    { type: 'readout', id: 'bright', label: 'In our sky', value: () => bright(far / LY) },
    { type: 'readout', id: 'next', label: 'Likely to explode one day, this close', value: () => next(app).filter((s) => s.ly <= far).map((s) => s.name).join(', ') || 'No star we know of' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The iron is measured. The paths of the star families are worked out from their motion today. The bubble is drawn as a neat ball, and the real one is ragged. The explosions are spaced evenly as a sketch: nobody knows just when or where each one was. Other nearby families may have sent some of the iron' },
  ],
  labels(app, f) {
    if (app.engine.travelling) return [];
    const at = (key: string, text: string, pos: Vec3, priority: number, offset = 10): Label => ({ key, text, dir: sub(pos, f.eye), kind: 'place', priority, offset });
    if (app.viewId === 'danger') return next(app).filter((s) => s.ly < Math.max(200, far * 1.5)).map((s) => at(`sn-${s.name}`, s.name, s.pos, 80));
    const seen = new Set<string>();
    const out: Label[] = [];
    FAMILIES.forEach(({ name }, i) => {
      const p = familyAt(i, ago);
      if (!p || seen.has(name)) return;
      seen.add(name);
      out.push(at(`fam-${name}`, name, placeAt(p, ago), i < 2 ? 85 : 70));
    });
    const lit = BLASTS.find((b) => b.ago >= ago && b.ago - ago < 0.3);
    if (lit) out.push(at('blast', 'A star explodes', placeAt(lit.pos, ago), 90, -30));
    if (bubbleRadius(ago) > 60) out.push(at('bubble', 'Edge of the bubble', sub(placeAt(BUBBLE.centre, ago), scale(galToWorld([0, 0, -1]), bubbleRadius(ago) * AU_PER_PC)), 75, -14));
    return out;
  },
  tick(app, f) {
    if (!past(app) || app.engine.travelling || !running) return;
    ago = Math.max(0, ago - f.dt * 0.5);
    if (ago === 0) running = false;
    put(app);
  },
};
