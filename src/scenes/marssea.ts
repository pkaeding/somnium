import { localFrame } from '../core/observer';
import { spin } from '../core/ephemeris';
import { ARCTIC, CLAIMS, DRY, EARTH_SEAS, HELLAS, NORTH, sea, TOP, volume } from '../core/marssea';
import { subPoint } from '../core/search';
import { kmToAu } from '../core/units';
import { add, dot, scale, sub } from '../core/vec';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const R = 3389.5, DAY = 86400e3;
let level = -3800;
let frozen = false;
let running = false;
let last = 0;
const PLACES: readonly [string, number, number][] = [['Northern plains', 50, -35], ['Olympus Mons', 18.6, -133.8], ['Hellas', -42, 70], ['Mariner Valleys', -12, -70], ['Jezero crater', 18.4, 77.5], ['Gale crater', -4.6, 137.4], ['Zhurong’s beach', 25.1, 109.9]];
const n = (v: number, d = 2): string => (v >= 1e6 ? `${Number((v / 1e6).toPrecision(d))} million` : Number(v.toPrecision(d)).toLocaleString('en-US'));
/** Height of the sea, in words: nobody cares about the zero level. */
const nearest = () => CLAIMS.find((c) => Math.abs(c.level - level) < 60);
/** Summer at the place, late in its morning, so that it is well lit. */
function lit(from: number, lat: number, lon: number): number {
  let best = from, top = -99; for (let d = 0; d < 690; d += 10) { const s = subPoint('mars', 'sun', from + d * DAY).lat * Math.sign(lat); if (s > top) { top = s; best = from + d * DAY; } }
  let at = best, off = 999; for (let h = 0; h < 25; h += 0.25) { const t = best + h * 3600e3, g = Math.abs(((subPoint('mars', 'sun', t).lon - lon - 25 + 540) % 360) - 180); if (g < off) { off = g; at = t; } }
  return at;
}
const over = (app: App, instant: boolean, p: { lat: number; lon: number }, radii: number): void => {
  app.time(lit(app.today, p.lat, p.lon)); app.rate(0); const u = localFrame(spin('mars', app.engine.clock.ms), R, p.lat, p.lon).up;
  app.go(orbitView('mars', kmToAu(R * radii), (Math.atan2(-u[2], u[0]) * 180) / Math.PI, (Math.asin(u[1]) * 180) / Math.PI), instant);
};

export const marsSea: SceneDef = {
  id: 'mars-seas', q: null, title: 'The lost seas of Mars', question: 'Did Mars once have seas?',
  answer: [
    'It had lakes and rivers, that much is sure. Rovers have driven over their dried mud. Many scientists think that there was a sea too, over the low, smooth plains of the north, more than three and a half billion years ago.',
    'Mars is small. It cooled fast, and lost the magnetic field that had sheltered its air. The Sun then stripped much of that air away, the cold set in, and the water went. Some escaped into space, and some is locked up in the rocks or frozen in the ground.',
    'Not everyone agrees about the sea. The old shorelines do not run level, as a shore should. But in 2025 the Chinese rover Zhurong’s radar showed layers under the ground, sloping just as a beach does. The name given to the lost sea is Oceanus Borealis, the northern ocean.',
  ],
  setup(app) {
    level = -3800; frozen = false; running = false; const s = app.engine.marsSea; s.on = true; s.level = level; s.frozen = false;
    app.options({ orbits: false, bodyNames: false, starNames: false, only: ['mars', 'sun'], deepSky: false, limitMag: 4 });
  },
  views: [
    { id: 'north', label: 'The northern sea', go: (a, i) => over(a, i, NORTH, 3.6) },
    { id: 'hellas', label: 'The deepest hole', go: (a, i) => over(a, i, HELLAS, 3.6) },
  ],
  controls: (app) => [
    { type: 'choice', id: 'claim', label: 'Show', options: [...CLAIMS.map((c) => ({ value: c.id, label: c.label })), { value: '', label: 'My own' }], get: () => nearest()?.id ?? '', set: (v) => { const c = CLAIMS.find((x) => x.id === v); if (c) level = c.level; running = false; app.refresh(); } },
    { type: 'slider', id: 'level', label: 'Fill it up', min: DRY, max: TOP, step: 20, get: () => level, set: (v) => { level = v; running = false; }, format: () => (level <= DRY ? 'dry' : `${n(sea(level).share * 100)}% covered`) },
    { type: 'toggle', id: 'run', label: 'Let it dry out', get: () => running, set: (v) => { running = v; if (v && level <= DRY) level = -3800; } },
    { type: 'toggle', id: 'frozen', label: 'Freeze it over', get: () => frozen, set: (v) => { frozen = v; } },
    { type: 'readout', id: 'much', label: 'That much water', value: () => { const v = volume(level); return v < 1e4 ? 'Nothing. Today liquid water would boil or freeze' : `${n(v)} cubic km. That is ${v > ARCTIC ? `${n(v / ARCTIC)} times` : `${n((100 * v) / ARCTIC)}% of`} the Arctic Ocean, or ${n((100 * v) / EARTH_SEAS)}% of all Earth’s seas`; } },
    { type: 'readout', id: 'spread', label: 'Spread evenly over Mars', value: () => `${n(sea(level).deep)} metres deep` },
    { type: 'readout', id: 'clue', label: 'Is that a fair guess?', value: () => 'In 2015 a NASA team worked out from the kinds of water left in the air how much must have gone: enough to cover all of Mars 137 metres deep. Poured into the real lowlands, that covers 19% of it. The more likely shoreline here gives almost the same' },
    { type: 'readout', id: 'cold', label: 'Warm or frozen?', value: () => 'Nobody knows. The young Sun was a quarter fainter, so the sea may have worn a lid of ice for most of its life' },
    { type: 'readout', id: 'left', label: 'Is there water left?', value: () => 'Plenty, as ice: at the poles, and under the ground in many places. Quakes on Mars also hint at wet rock more than ten km down' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The heights are NASA’s laser survey of today’s Mars, about 30 km to a dot, and the slopes are shaded stronger than life. The ground has moved since, and the biggest volcanoes were still growing. The model fills every low place, joined up or not. The colours of the water and ice are ours' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) { level = Math.max(DRY, level - dt * 260); if (level <= DRY) running = false; }
    const s = app.engine.marsSea; s.level = level; s.frozen = frozen;
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return []; const m = f.pos.get('mars')!, s = f.spin.get('mars')!;
    return PLACES.flatMap(([text, lat, lon]) => { const up = localFrame(s, R, lat, lon).up, at = add(m, scale(up, kmToAu(R * 1.004))), dir = sub(f.eye, at); return dot(up, dir) > 0.35 * Math.hypot(...dir) ? [{ key: `ms-${text}`, text, dir: sub(at, f.eye), kind: 'place' as const, priority: 100, offset: 0 }] : []; });
  },
};
