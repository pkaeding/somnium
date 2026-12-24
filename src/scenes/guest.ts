import { raDecToWorld } from '../core/frames';
import { rng } from '../core/galaxy';
import { BY_DAY, FIRST, GONE, looked, PLACE, wide } from '../core/guest';
import { DAY, seen } from '../core/meet';
import { skyView } from '../core/view';
import { kmToAu } from '../core/units';
import { addScaled, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 9000;
let view = 'sky';
let day = 0;
let year = 1054.5;
let running = true;
let last = 0;
let shape = new Float32Array(0);
let gas = new Float32Array(0);
let glow = new Float32Array(0);
const date = () => new Date(FIRST + (day - 6 + 1 / 3) * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const guest: SceneDef = {
  id: 'guest-star-of-1054', q: null, title: 'The guest star of 1054', question: 'Has a star ever shone in broad daylight?',
  answer: [
    'Yes. In July 1054 a new star appeared in Taurus, so bright that it could be seen by day for 23 days. At night it stayed in sight for almost two years.',
    'Astronomers at the court of China wrote down where it was, and called it a “guest star”. It was no new star. It was an old one blowing itself apart, a supernova.',
    'Look at the same spot with a telescope today and there is a tangled, glowing cloud, still flying outward: the Crab Nebula. In its middle is what is left of the star, a pulsar that spins 30 times a second.',
  ],
  perView: true,
  setup(app) {
    view = 'sky'; day = 0; year = 1054.5; running = true; const r = rng(1054); shape = new Float32Array(MANY * 3); gas = new Float32Array(MANY * 3); glow = new Float32Array(1500 * 3);
    // Threads: short random walks over the shell, longer than it is wide, as the Crab is.
    let p: Vec3 = [0, 0, 0], d: Vec3 = [0, 0, 0];
    for (let i = 0; i < MANY; i++) {
      if (i % 75 === 0) { const z = r() * 2 - 1, a = r() * 2 * Math.PI, q = Math.sqrt(1 - z * z), s = 0.35 + 0.6 * Math.sqrt(r()); p = [s * q * Math.cos(a), s * z, s * q * Math.sin(a)]; d = [(r() - 0.5) * 0.03, (r() - 0.5) * 0.03, (r() - 0.5) * 0.03]; }
      d = [d[0] * 0.97 + (r() - 0.5) * 0.009, d[1] * 0.97 + (r() - 0.5) * 0.009, d[2] * 0.97 + (r() - 0.5) * 0.009];
      p = [p[0] + d[0] + (r() - 0.5) * 0.012, p[1] + d[1] + (r() - 0.5) * 0.012, p[2] + d[2] + (r() - 0.5) * 0.012]; const t = 0.6; shape.set([p[0] * 1.3 * Math.cos(t) - p[1] * 0.9 * Math.sin(t), p[0] * 1.3 * Math.sin(t) + p[1] * 0.9 * Math.cos(t), p[2] * 0.9], i * 3);
    }
    for (let i = 0; i < glow.length; i++) glow[i] = (r() + r() + r() - 1.5) * 0.75;
    app.rate(0);
  },
  views: [
    { id: 'sky', label: 'Dawn, July 1054', go: (a: App, i: boolean) => { view = 'sky'; a.engine.motes.sets = []; a.options({ orbits: false, only: ['sun'], ground: false, atmosphere: false, constellations: true, constellationNames: true, bodyNames: false, starNames: false, deepSky: false, limitMag: 5.5 }); a.go(skyView(a.today, PLACE, raDecToWorld(0, 90), 42), i); } },
    { id: 'cloud', label: 'The cloud it left', go: (a: App, i: boolean) => { view = 'cloud'; year = 1054.5; running = true; a.options({ orbits: false, only: [], constellations: false, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 3 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
  ],
  controls: () => [
    ...(view === 'sky' ? [
      { type: 'slider' as const, id: 'day', label: 'Days after it appeared', min: 0, max: GONE, step: 1, get: () => day, set: (v: number) => { day = v; running = false; }, format: (v: number) => String(Math.round(v)) },
      { type: 'toggle' as const, id: 'run', label: 'Let the days pass', get: () => running, set: (v: boolean) => { running = v; if (v && day >= GONE) day = 0; } },
      { type: 'readout' as const, id: 'date', label: 'Date then', value: date },
      { type: 'readout' as const, id: 'look', label: 'The guest star is', value: () => { const m = looked(day); return day <= BY_DAY ? 'Brighter than Venus, and in sight all day long' : m < -1.5 ? 'Brighter than any other star, though lost by day' : m < 1.5 ? 'Like one of the bright stars' : m < 5.8 ? 'Fading. You must know where to look' : 'Gone from sight'; } },
      { type: 'readout' as const, id: 'said', label: 'What they wrote', value: () => 'That it was as bright by day as Venus, with rays in all directions, and reddish white. The Emperor was told that it was a good sign' },
      { type: 'readout' as const, id: 'who', label: 'Who else saw it?', value: () => 'People in Japan and in the Islamic world wrote of it. Oddly, nothing certain has been found from Europe. A rock painting in New Mexico shows a star beside a crescent Moon. It may be this: at dawn there on 5 July by the old calendar, the thin Moon stood right beside it' },
    ] : [
      { type: 'slider' as const, id: 'year', label: 'Year', min: 1054, max: 2030, step: 1, get: () => Math.floor(year), set: (v: number) => { year = v; running = false; }, format: (v: number) => String(Math.floor(v)) },
      { type: 'toggle' as const, id: 'run', label: 'Let the years pass', get: () => running, set: (v: boolean) => { running = v; if (v && year >= 2026) year = 1054.5; } },
      { type: 'readout' as const, id: 'wide', label: 'From side to side', value: () => { const w = wide(year); return w < 0.05 ? 'Hardly anything yet' : `About ${w < 1 ? w.toFixed(1) : Math.round(w)} light-year${Math.round(w) === 1 && w >= 1 ? '' : 's'}`; } },
      { type: 'readout' as const, id: 'clue', label: 'How do we know it’s the same one?', value: () => 'Compare photographs taken years apart, and you can see it grow. Run that backwards and it starts about nine hundred years ago, just where the Chinese put their guest star' },
      { type: 'readout' as const, id: 'when', label: 'When did it really happen?', value: () => 'About 6,500 years earlier. That is how long its light took to get here' },
      { type: 'readout' as const, id: 'next', label: 'When is the next one?', value: () => 'Nobody can say. The last one seen in our galaxy without a telescope was in 1604, and Kepler watched it. Betelgeuse will go one day, perhaps in a hundred thousand years' },
    ]),
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'sky' ? 'The Moon is where it really was. How the star faded between the dates on record is a guess, and its dot is only a sign of its brightness' : 'The size keeps to a steady 1,500 km a second, which is close to the truth. The threads are made up. Real photographs show finer ones, in more colours') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = running && !app.engine.travelling;
    if (view === 'sky') {
      if (go) { day = Math.min(GONE, day + dt * (day < BY_DAY ? 2.5 : 40)); if (day >= GONE) running = false; }
      const m = looked(day), at = (d: Vec3): Vec3 => addScaled(f.eye, d, 10), ms = FIRST + day * DAY;
      app.engine.marks.marks = app.engine.travelling ? [] : [...(m < 5.9 ? [{ pos: at(PLACE), color: '#fff1dc', px: 10 + 66 * ((6 - m) / 12) ** 1.6 }] : []), { pos: at(seen('moon', ms)), color: '#d8d4cc', px: 44 }]; return;
    }
    if (go) { year = Math.min(2026, year + dt * 95); if (year >= 2026) running = false; }
    const s = 0.02 + (1.05 * wide(year)) / wide(2026); for (let i = 0; i < gas.length; i++) gas[i] = shape[i]! * s; const mist = new Float32Array(glow.length); for (let i = 0; i < mist.length; i++) mist[i] = glow[i]! * s;
    app.engine.motes.sets = [{ at: mist, color: '#9ec5ff', px: 26 * Math.min(1, s + 0.2), alpha: 0.015 + 0.055 * Math.min(1, s) }, { at: gas, color: '#ff8a5a', px: 1.8 + 1.6 * s, alpha: 0.12 + 0.33 * s }];
    app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#cfe0ff', px: year < 1057 ? 180 : 16 + (Math.floor(f.t * 4) % 2 ? 6 : 0) }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, dir: Vec3, offset: number): Label => ({ key, text, dir, kind: 'place', priority: 110, offset }), ms = FIRST + day * DAY;
    return view === 'sky' ? [tag('gu-g', looked(day) < 5.9 ? 'The guest star' : 'Nothing left to see', PLACE, 24), tag('gu-m', 'Moon', seen('moon', ms), 22)] : year > 1300 ? [tag('gu-p', 'Pulsar', sub(onStage([0, 0, 0]), f.eye), 30)] : [];
  },
};
