import { LISTED, listed, rule, WORLDS } from '../core/planethood';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const CROWD = 1400, PATH = 1.15, FROM = 1770, TO = 2030;
let view = 'path';
let world = WORLDS[0]!;
let more = 0;
let year = 2026;
let running = false;
let last = 0;
let time = 0;
/** 0: the crowd is there. 1: it has been swept away. */
let swept = 0;
let drawn = '';
const d = rng(17), crumbs = Array.from({ length: CROWD }, () => ({ a: 2 * Math.PI * d(), r: 1 + (d() + d() - 1) * 0.24, y: (d() - 0.5) * 0.16, s: d() }));
const dust: Motes = { at: new Float32Array(3 * CROWD), color: '#b9c4d8', px: 6, alpha: 0.75 };
const times = () => 10 ** more, power = () => rule(world.weight * times(), world.au), rules = () => power() >= 1;
const n = (v: number, k = 2) => Number(v.toPrecision(k)).toLocaleString('en-US');
const K = (au: number) => 1.45 * Math.sqrt(au / 40);
const spot = (r: number, a: number, y = 0): Vec3 => [r * Math.cos(a), y, -r * Math.sin(a)];
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, X = (y: number) => 24 + ((y - FROM) / (TO - FROM)) * (w - 34), Y = (c: number) => foot - (c / 25) * (foot - 6);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; for (const c of [8, 20]) { g.fillText(String(c), 0, Y(c)); g.fillStyle = 'rgba(236,230,216,0.15)'; g.fillRect(24, Y(c), w - 34, 1); g.fillStyle = '#b9b3a6'; }
  g.textAlign = 'center'; for (const y of [1800, 1850, 1900, 1950, 2000]) g.fillText(String(y), X(y), h - 7);
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2; g.beginPath(); for (let y = FROM; y <= TO; y += 0.5) (y === FROM ? g.moveTo : g.lineTo).call(g, X(y), Y(listed(y).length)); g.stroke();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(year), Y(listed(year).length), 4, 0, 7); g.fill();
}

export const planethood: SceneDef = {
  id: 'is-pluto-a-planet', q: null, title: 'Is Pluto a planet?', question: 'Why isn’t Pluto a planet any more?',
  answer: [
    'Pluto didn’t change. We found out that it has company. It is one of a great crowd of icy worlds beyond Neptune, and in 2005 one turned up that is heavier than Pluto: Eris.',
    'So either there would be many more planets, or one fewer. In 2006 astronomers voted. A planet must go round the Sun, be heavy enough to be round, and have cleared its path of other things. Pluto fails only the last.',
    'It had happened before. For fifty years Ceres was a planet too, until it turned out to be one of a crowd.',
  ],
  perView: true,
  setup(app) {
    view = 'path'; world = WORLDS[0]!; more = 0; year = 2026; running = false; time = 0; swept = 0; drawn = '';
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    L.set('pp-path', { space: 'world', color: '#f0c15a', width: 1.6, alpha: 0.7, pts: () => (view === 'path' ? circle([0, 0, 0], [0, 1, 0], PATH).map(onStage) : []) });
    LISTED.forEach((p, i) => L.set(`pp-${i}`, { space: 'world', color: p.small ? '#ff9a6b' : p.name === 'Pluto' ? '#e8d3b0' : '#8fb8ff', width: 1.2, alpha: p.small ? 0.5 : 0.6, pts: () => (view === 'count' && year >= p.from && year < p.to ? circle([0, 0, 0], [0, 1, 0], K(p.au)).map(onStage) : []) }));
  },
  views: ([['path', 'Clear a path'], ['count', 'Count them, year by year']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; a.engine.motes.sets = id === 'path' ? [dust] : [];
    a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.95, fov: 45 }, i);
  } })),
  controls: () => (view === 'path' ? [
    { type: 'choice', id: 'world', label: 'World', options: WORLDS.map((w) => ({ value: w.id, label: w.name })), get: () => world.id, set: (v) => { world = WORLDS.find((w) => w.id === v)!; more = 0; swept = rules() ? 1 : 0; } },
    { type: 'slider', id: 'more', label: 'Make it heavier', min: 0, max: 3, step: 0.02, get: () => more, set: (v) => { more = v; }, format: () => (more === 0 ? 'As it is' : `${n(times())} times`) },
    { type: 'readout', id: 'rule', label: 'Can it clear its path?', value: () => (rules() ? `Yes, ${power() > 20 ? 'easily' : 'given time'}. It scores ${n(power())}, and 1 is enough` : `No. It scores ${n(power())}, and needs 1. It would have to be ${n(1 / power())} times heavier`) },
    { type: 'readout', id: 'is', label: `So it is`, value: () => (rules() ? 'A planet' : 'A dwarf planet') },
    { type: 'readout', id: 'gap', label: 'Isn’t the line arbitrary?', value: () => 'Less than you might think. The weakest true planet, Mars, scores 54. The best of the dwarfs, Ceres, scores 0.04. Nothing we know of comes anywhere in between' },
    { type: 'readout', id: 'row', label: 'Not everyone agrees', value: () => 'Fewer than one astronomer in twenty voted, and some still think that being round should be enough. Then there would be dozens of planets, perhaps hundreds' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The score is a published one, worked out from weight and distance. The crowd is a sketch, with far fewer and far bigger crumbs than the real ones. Pluto’s path is really a tilted oval. Clearing takes millions of years or more, not seconds' },
  ] : [
    { type: 'slider', id: 'year', label: 'Year', min: FROM, max: TO, step: 1, get: () => year, set: (v) => { year = v; running = false; }, format: (v) => String(Math.floor(v)) },
    { type: 'toggle', id: 'run', label: 'Let the years run', get: () => running, set: (v) => { running = v; if (v && year > 2028) year = FROM; } },
    { type: 'readout', id: 'count', label: 'Planets', value: () => { const l = listed(year), s = l.filter((p) => p.small).length; return `${l.length}${s ? `, ${s} of them tiny ones between Mars and Jupiter` : ''}`; } },
    { type: 'readout', id: 'news', label: 'What happened', value: () => (year < 1781 ? 'The six that anyone can see, counting our own' : year < 1801 ? 'William Herschel finds Uranus' : year < 1845 ? 'Giuseppe Piazzi finds Ceres on the first night of 1801. Pallas, Juno and Vesta soon follow, and schoolbooks count eleven' : year < 1852 ? 'New little ones turn up every year, and Neptune too. The list is getting silly' : year < 1930 ? 'The little ones are given numbers, and a name of their own: asteroids. Eight planets remain' : year < 2006 ? 'Clyde Tombaugh finds Pluto. It was thought to be as heavy as the Earth, but every new measurement made it lighter' : 'Pluto is moved to the dwarf planets. Eight again') },
    { type: 'readout', id: 'word', label: 'The word itself', value: () => '“Planet” comes from the Greek for wanderer. To the Greeks the Sun and Moon were planets, and the Earth was not' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'There was no official list until 2006, so the count is what most books said, and different books dropped the asteroids at different times. Paths are drawn as circles, with the outer ones pulled in to fit' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = !app.engine.travelling; if (go) time += dt;
    const sun: Mark = { pos: onStage([0, 0, 0]), color: '#fff2c0', px: 40 };
    if (view === 'path') {
      if (go) swept = Math.max(0, Math.min(1, swept + (rules() ? dt / 3 : -dt / 1.2)));
      crumbs.forEach((c, i) => { const k = Math.max(0, Math.min(1, swept * 1.6 - c.s * 0.6)), p = spot(PATH * c.r + k * k * 3 * (c.s > 0.3 ? 1 : -0.38), c.a + (time * 0.12) / c.r ** 1.5 + k * 1.5, c.y * (1 + 4 * k)); dust.at.set(k >= 1 ? [0, -99, 0] : p, 3 * i); });
      app.engine.marks.marks = [sun, { pos: onStage(spot(PATH, 5.4 + time * 0.12)), color: world.color, px: 26 + 9 * more + (world.weight > 0.05 ? 16 : 0) }];
    } else {
      if (go && running) { year += dt * 9; if (year >= TO) { year = TO; running = false; } }
      app.engine.marks.marks = [sun, ...listed(year).map((p, i) => ({ pos: onStage(spot(K(p.au), i * 2.4 + (time * 0.5) / Math.max(0.6, p.au) ** 0.8)), color: p.small ? '#ff9a6b' : '#dfe8ff', px: p.small ? 13 : 20 }))];
      const key = String(Math.floor(year)); if (key !== drawn) { drawn = key; app.chart({ title: 'How many planets there were', alt: `In ${key} books counted ${listed(year).length} planets`, height: 130, lift: true, draw: graph }); }
      return;
    }
    if (drawn !== 'none') { drawn = 'none'; app.chart(null); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 18): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'path') return [tag('pp-w', world.name, spot(PATH, 5.4 + time * 0.12), 20)];
    return [tag('pp-y', String(Math.floor(year)), [0, 0, 0]), ...listed(year).flatMap((p, i) => (['Uranus', 'Neptune', 'Pluto', 'Ceres'].includes(p.name) ? [tag(`pp-l${p.name}`, p.name, spot(K(p.au), i * 2.4 + (time * 0.5) / Math.max(0.6, p.au) ** 0.8), 14)] : []))];
  },
};
