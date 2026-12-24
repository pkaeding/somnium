import { ALL, hoursAt, PATCHES, SEEN, showing } from '../core/deepfield';
import { raDecToWorld } from '../core/frames';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { addScaled, cross, norm, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const AT = raDecToWorld(53.16, -27.79), NORTH = raDecToWorld(0, 90), COLORS = ['#ffd9a8', '#cfe0ff', '#ffb08a', '#ffffff'], BIG = 46, EACH = 170, HALF = 1.22;
let view = 'sky';
let k = 0;
let running = true;
let last = 0;
/** Faint ones by colour, in the order that they come into sight; big ones as little discs of dots. */
let faint: Float32Array[] = [];
let discs: Float32Array[] = [];
const hours = () => hoursAt(k), count = () => showing(hours());
/** A square or ring on the sky round `c`, `r` degrees out. */
const shape = (c: Vec3, r: number, sides: number): Vec3[] => { const x = norm(cross(NORTH, c)), y = cross(c, x), a = (r * Math.PI) / 180; return Array.from({ length: sides + 1 }, (_, i) => { const t = ((i + 0.5) / sides) * 2 * Math.PI; return norm(addScaled(addScaled(c, x, a * Math.cos(t)), y, a * Math.sin(t))); }); };
const moonAt = (): Vec3 => norm(addScaled(AT, norm(cross(NORTH, AT)), 0.03));
const n = (v: number) => Number(v.toPrecision(2)).toLocaleString('en-US');

export const deepfield: SceneDef = {
  id: 'how-many-galaxies', q: null, title: 'How many galaxies?', question: 'How many galaxies are there?',
  answer: [
    'At least 200 billion within sight, and perhaps ten times that. That’s 25 or more for every person alive, each with its millions or billions of stars.',
    'We know because somebody stared at nothing. In 2003 and 2004 the Hubble telescope was pointed at a spot of sky that looked empty, a tenth as wide as the Moon, and left to gather light for eleven days. The picture is called the Hubble Ultra-Deep Field.',
    'The spot was not empty. It held about 10,000 galaxies. And there is no reason to think that it’s special: any other spot would do.',
  ],
  perView: true,
  setup(app) {
    view = 'sky'; k = 0; running = true;
    const r = rng(77), put = () => (r() * 2 - 1) * HALF, sets: number[][] = COLORS.map(() => []), big: number[][] = COLORS.map(() => []);
    for (let i = 0; i < SEEN; i++) sets[i % 4]!.push(put(), put(), 0);
    for (let g = 0; g < BIG; g++) {
      const cx = put() * 0.95, cy = put() * 0.95, size = 0.022 + 0.075 * r() ** 2.5, tip = 0.25 + 0.75 * r(), turn = r() * Math.PI, wind = r() < 0.6;
      for (let i = 0; i < EACH; i++) { const q = r() ** 0.8, a = wind ? q * 5 + (i % 2) * Math.PI + (r() - 0.5) * 0.9 : r() * 2 * Math.PI, x = size * q * Math.cos(a), y = size * q * Math.sin(a) * tip; big[g % 4]!.push(cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn), 0); }
    }
    faint = sets.map((s) => new Float32Array(s)); discs = big.map((s) => new Float32Array(s));
    app.rate(0);
    const L = app.engine.lines;
    L.set('df-spot', { space: 'sky', color: '#f0c15a', width: 1.8, alpha: 1, pts: () => (view === 'sky' ? shape(AT, 0.02 * Math.SQRT2, 4) : []) });
    L.set('df-moon', { space: 'sky', color: '#ece6d8', width: 1.8, alpha: 0.9, pts: () => (view === 'sky' ? shape(moonAt(), 0.26, 40) : []) });
    L.set('df-edge', { space: 'world', color: '#f0c15a', width: 1.6, alpha: 0.8, pts: () => (view === 'patch' ? ([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]] as const).map(([x, y]) => onStage([x * 1.27, y * 1.27, 0])) : []) });
  },
  views: [
    { id: 'sky', label: 'An empty spot', go: (a, i) => { view = 'sky'; a.options({ orbits: false, only: ['sun'], ground: false, atmosphere: false, constellations: true, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 9 }); a.go(skyView(a.today, norm(addScaled(AT, sub(moonAt(), AT), 0.5)), NORTH, 9), i); } },
    { id: 'patch', label: 'Stare at it', go: (a: App, i: boolean) => { view = 'patch'; k = 0; a.options({ orbits: false, only: [], constellations: false, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The spot', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
  ],
  controls: () => [
    ...(view === 'patch' ? [
      { type: 'slider' as const, id: 'k', label: 'Light gathered for', min: 0, max: 1, step: 0.005, get: () => k, set: (x: number) => { k = x; running = false; }, format: () => { const h = hours(); return h < 1 ? `${Math.round(h * 60)} minutes` : h < 48 ? `${Math.round(h)} hour${Math.round(h) === 1 ? '' : 's'}` : `${(h / 24).toFixed(0)} days`; } },
      { type: 'toggle' as const, id: 'run', label: 'Keep staring', get: () => running, set: (x: boolean) => { running = x; if (x && k >= 1) k = 0; } },
      { type: 'readout' as const, id: 'count', label: 'Galaxies in sight', value: () => count().toLocaleString('en-US') },
      { type: 'readout' as const, id: 'sum', label: 'Now the whole sky', value: () => `The sky has room for ${n(PATCHES / 1e6)} million spots like this. With 10,000 in each, that makes ${n(ALL / 1e9)} billion galaxies` },
      { type: 'readout' as const, id: 'faint', label: 'And the ones too faint?', value: () => 'There must be many small ones that even Hubble missed. One count in 2016 made it two trillion in all, but others think that is too many' },
      { type: 'readout' as const, id: 'old', label: 'How old is the light?', value: () => 'Up to 13 billion years. The faintest specks are among the first galaxies there ever were, seen as babies' },
    ] : [
      { type: 'readout' as const, id: 'where', label: 'Where is it?', value: () => 'In Fornax, the Furnace, a dim group of stars below Orion. The gold square is the spot at its true size, and the ring is as big as the Moon' },
      { type: 'readout' as const, id: 'small', label: 'How small is that?', value: () => 'Like a one-millimetre speck of paper held a metre away' },
      { type: 'readout' as const, id: 'why', label: 'Why stare at nothing?', value: () => 'The first time, in 1995, some thought it a waste of the telescope. If nothing had shown up, ten days would have been lost. Instead there were 3,000 galaxies, and the picture became one of the best known in astronomy' },
    ]),
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'sky' ? 'The stars are the real ones. The spot and the Moon’s ring are drawn at their true sizes' : 'A made-up picture with the right number of galaxies, not Hubble’s own. The big ones are drawn as little wheels, and the rest as specks. How fast they fill the picture is a fair guess') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (view !== 'patch') { app.engine.motes.sets = []; return; }
    if (running && !app.engine.travelling) { k = Math.min(1, k + dt / 16); if (k >= 1) running = false; }
    const c = count(), glow = Math.min(1, (c / SEEN) ** 0.35);
    app.engine.motes.sets = [...discs.map((at, i) => ({ at, color: COLORS[i]!, px: 5, alpha: 0.42 * glow, count: Math.ceil(((BIG / 4) * Math.min(1, c / 900))) * EACH })), ...faint.map((at, i) => ({ at, color: COLORS[i]!, px: 2.4 + i * 0.35, alpha: 0.16 + 0.12 * i, count: Math.floor(c / 4) }))];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, dir: Vec3, offset: number): Label => ({ key, text, dir, kind: 'place', priority: 110, offset });
    return view === 'sky' ? [tag('df-s', 'The spot', AT, 18), tag('df-m', 'The Moon’s size', moonAt(), -30)] : count() === 0 ? [tag('df-n', 'Nothing here', sub(onStage([0, 0, 0]), f.eye), 0)] : [];
  },
};
