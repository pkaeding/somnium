import { blow, RADIUS, SPOT, width, wind } from '../core/jupiter';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const COUNT = { low: 2600, medium: 4500, high: 7000 } as const, R = 1.5;
let view = 'flow';
let year = 2026;
let running = true;
let last = 0;
let days = 0;
let lat = new Float32Array(0), lon = new Float32Array(0), left = new Float32Array(0);
let dice = rng(6);
let sets: Motes[] = [];
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
/** Longitudes from the middle of the side you see. */
const at = (la: number, lo: number, r = R): Vec3 => { const a = (la * Math.PI) / 180, b = (lo * Math.PI) / 180; return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)]; };
/** One in thirty starts in the spot, so that its turning shows. */
const seed = (i: number) => { left[i] = 4 + 16 * dice(); if (i % 30 === 0) { const u = 2 * Math.PI * dice(), r = Math.sqrt(dice()); lat[i] = SPOT.lat + 6 * r * Math.sin(u); lon[i] = (r * Math.cos(u) * half()) / Math.cos((lat[i]! * Math.PI) / 180); return; } const z = 2 * dice() - 1; lat[i] = Math.max(-68, Math.min(68, (Math.asin(z) * 180) / Math.PI)); lon[i] = -90 + 180 * dice(); };
const half = () => width(year) / 2 / ((Math.PI * RADIUS) / 180);
const inSpot = (la: number, lo: number) => Math.hypot((lo * Math.cos((la * Math.PI) / 180)) / (width(year) / 2 / ((Math.PI * RADIUS) / 180)), (la - SPOT.lat) / 6) < 1.05;
const again = (app: App) => { const c = COUNT[app.engine.quality]; lat = new Float32Array(c); lon = new Float32Array(c); left = new Float32Array(c); dice = rng(6); for (let i = 0; i < c; i++) seed(i); sets = (['#ffd9a0', '#9cc4ff', '#ff6a45'] as const).map((color) => ({ at: new Float32Array(3 * c), color, px: color === '#ff6a45' ? 7 : 5, alpha: color === '#ff6a45' ? 0.9 : 0.55, count: 0 })); days = 0; lay(); };
/** East, west, and the spot, each in its own colour. */
function lay(): void { const k = [0, 0, 0]; for (let i = 0; i < lat.length; i++) { const s = inSpot(lat[i]!, lon[i]!) ? 2 : wind(lat[i]!) >= 0 ? 0 : 1; sets[s]!.at.set(at(lat[i]!, lon[i]!, R * 1.004), 3 * k[s]!++); } sets.forEach((s, i) => (s.count = k[i]!)); }

export const jupiterStorms: SceneDef = {
  id: 'jupiters-storms', q: null, title: 'Storms on Jupiter', question: 'What is Jupiter’s Great Red Spot?',
  answer: [
    'A storm, wider than the whole Earth. People have watched it since at least 1831. It turns once in about four and a half days, with winds of over 400 km an hour round its rim.',
    'It lasts so long because there is no ground for it to blow itself out on. Below the clouds the gas just gets thicker. And it rolls like a ball between two streams of wind that go opposite ways, which keep it spinning. A storm that turns this way, round high pressure, is an anticyclone.',
    'It is shrinking. A century ago nearly three Earths would have fitted side by side in it. Now there is room for little more than one.',
  ],
  perView: true,
  setup(app) { view = 'flow'; year = 2026; running = true; again(app); app.rate(0);
    app.engine.lines.set('jp-rim', { space: 'world', color: '#ff8a60', width: 2.4, alpha: 0.95, pts: () => (view === 'flow' ? Array.from({ length: 61 }, (_, i) => { const u = (2 * Math.PI * i) / 60, la = SPOT.lat + 6 * Math.sin(u); return onStage(at(la, (Math.cos(u) * half()) / Math.cos((la * Math.PI) / 180), R * 1.01)); }) : []) });
  },
  views: [
    { id: 'flow', label: 'Follow the winds', go: (a, i) => { view = 'flow'; a.engine.motes.sets = sets; a.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'Jupiter', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 7.4, yaw: -Math.PI / 2, pitch: -0.12, fov: 45 }, i); } },
    { id: 'real', label: 'Fly to Jupiter', go: (a, i) => { view = 'real'; a.engine.motes.sets = []; a.engine.stage.balls = []; a.time(a.today); a.options({ orbits: false, enlarge: 1, only: ['sun', 'jupiter', 'io', 'europa'], bodyNames: true, starNames: false, deepSky: false, limitMag: 5 }); a.go(orbitView('jupiter', kmToAu(RADIUS * 4.2), 0, 4), i); } },
  ],
  controls: (app) => (view === 'flow' ? [
    { type: 'slider', id: 'year', label: 'The spot in', min: 1890, max: 2040, step: 1, get: () => year, set: (v) => { year = v; }, format: (v) => String(v) },
    { type: 'readout', id: 'size', label: 'It is', value: () => `${n(width(year))} km wide: ${(width(year) / 12742).toFixed(1)} Earths${year > 2026 ? ', if it goes on shrinking like this' : ''}` },
    { type: 'toggle', id: 'run', label: 'Let the wind blow', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'days', label: 'Blowing for', value: () => `${days.toFixed(1)} Earth days` },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'again', label: 'Scatter again', run: () => { again(app); app.engine.motes.sets = sets; app.refresh(); } }] },
    { type: 'readout', id: 'streams', label: 'The colours', value: () => 'Gold blows east, blue blows west, red goes round the spot. The stripes of Jupiter lie between these streams. The fastest is about 540 km an hour' },
    { type: 'readout', id: 'high', label: 'An inside-out storm', value: () => 'Our great storms turn round low pressure. This one turns round high pressure, and its cloud tops stand some 8 km above the clouds beside it. It reaches a few hundred km down' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The winds are rounded from measured ones, and seen from a place that moves with the spot. The width is a straight line between a few measured years. How wide it was long ago is less certain' },
  ] : [
    { type: 'readout', id: 'day', label: 'The shortest day', value: () => 'Jupiter turns once in under ten hours, faster than any other planet. That spin is what pulls its weather out into stripes, and makes it bulge at the middle' },
    { type: 'readout', id: 'red', label: 'Why is it red?', value: () => 'Nobody is quite sure. Perhaps sunlight cooks the gases at the top of the storm into something reddish' },
    { type: 'readout', id: 'old', label: 'Is it the one seen in 1665?', value: () => 'A spot was seen then, and lost after 1713. A study in 2024 thinks that was another storm, and that today’s is about 190 years old' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Its size, shape and sunlight are real. The cloud picture is one moment, frozen: real clouds change from week to week, and the spot may not be on the side shown' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.06, Math.max(0, f.t - last)); last = f.t; if (view !== 'flow') return;
    if (running && !app.engine.travelling) { const h = dt * 12; days += h / 24; for (let i = 0; i < lat.length; i++) { const p = blow(lat[i]!, lon[i]!, h, year); lat[i] = p[0]; lon[i] = p[1]; left[i]! -= dt; if (Math.abs(lon[i]!) > 90) lon[i] = lon[i]! > 0 ? -90 : 90; if (left[i]! < 0) seed(i); } }
    lay(); app.engine.stage.balls = [{ id: 'jupiter', pos: [0, 0, 0], r: R, spin: { pole: [0, 1, 0], prime: [0, 0, 1] }, sun: [0, 0, -90], ambient: 0.16 }];
  },
  labels: (app, f): Label[] => {
    if (view !== 'flow' || app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return [tag('jp-s', 'The Great Red Spot', at(SPOT.lat - 8, 0, R * 1.02), 8), tag('jp-n', 'The fastest wind', at(24, 0, R * 1.02), -16)];
  },
};
