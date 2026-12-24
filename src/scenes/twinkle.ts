import { spin } from '../core/ephemeris';
import { altAz, localFrame } from '../core/observer';
import { airmass, cellSize, flicker, glint, N, patch, picture, sharpest } from '../core/seeing';
import { starPos } from '../core/stars';
import { kmToAu } from '../core/units';
import { norm } from '../core/vec';
import type { Label } from '../render/labels';
import { STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

/** A dark place where Sirius climbs high on a December evening. */
const PLACE = { lat: 20, lon: 0 };
const EVENING = Date.UTC(2026, 11, 20, 19, 40);
let view = 'eye';
let alt = 12;
let steady = false;
let mirror = 2.5;
let help: 'none' | 'bend' | 'space' = 'none';
let blur = 1;
let long = false;
let two = false;
let wind = 0;
let last = 0;
let next = 0;
let sum: Float32Array | null = null;
let shots = 0;
let clock = 0;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const sirius = (app: App, ms: number) => altAz(localFrame(spin('earth', ms), 6371, PLACE.lat, PLACE.lon), norm(starPos(app.engine.catalog, app.engine.starIndex('Sirius'))));
/** When it stands this high on its way up. */
function when(app: App, want: number): number { let [lo, hi] = [EVENING, EVENING + 5.6 * 36e5]; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sirius(app, m).alt < want) lo = m; else hi = m; } return lo; }
function aim(app: App, instant: boolean): void { const ms = when(app, alt), s = sirius(app, ms); app.time(ms); app.go({ mode: 'surface', site: { kind: 'body', body: 'earth', ...PLACE }, az: s.az, alt: Math.max(9, s.alt), fov: 34 }, instant); }
function trace(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, X = (i: number) => 62 + i, Y = (v: number, mid: number) => mid - (Math.min(2.3, v) - 1) * h * 0.2;
  for (const [name, planet, mid, color] of [['A star', false, h * 0.3, '#a9c8ff'], ['A planet', true, h * 0.8, '#f0c15a']] as const) {
    g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText(name, 0, mid);
    g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= w - 72; i++) { const v = steady ? 1 : glint(clock - (w - 72 - i) / 110, alt, planet, 2); (i ? g.lineTo : g.moveTo).call(g, X(i), Y(v, mid)); } g.stroke();
  }
}
function chart(app: App): void { app.chart(view === 'eye' ? { title: 'Brightness over the last three seconds', alt: `At ${Math.round(alt)} degrees up, a star flickers by about ${Math.round(flicker(alt, false) * 100)} percent and a planet by ${Math.round(flicker(alt, true) * 100)}`, height: 110, lift: true, draw: trace } : null); }
/** Seconds of arc across the picture. */
const FIELD = 2.1;
const APART = 0.35;
function restart(): void { sum = null; shots = 0; next = 0; }
function expose(app: App): void {
  const shot = picture(mirror, blur, wind, help === 'bend', help !== 'space'), cell = cellSize(mirror, blur); let l = shot.light;
  if (two) { const dx = Math.round(APART / cell), o = new Float32Array(l.length); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o[y * N + x] = (l[y * N + ((x + (dx >> 1)) % N)]! + 0.75 * l[y * N + ((x - (dx - (dx >> 1)) + N) % N)]!); l = o; }
  if (long) { sum ??= new Float32Array(l.length); shots++; for (let i = 0; i < l.length; i++) sum[i]! += l[i]!; l = sum; }
  const s = app.engine.seeing; s.crop = FIELD / (cell * N); s.show(l);
}

export const twinkle: SceneDef = {
  id: 'why-stars-twinkle', q: null, title: 'Why stars twinkle', question: 'Why do stars twinkle?',
  answer: [
    'They don’t. The air does it. Warm and cool pockets of air bend light a little, this way and that, and the wind sweeps them across your line of sight many times a second. The proper word for twinkling is scintillation.',
    'Low in the sky you look through far more air, so stars there flash and even change colour. Straight up they are calmer.',
    'Planets hardly twinkle. A star is so far away that it is a single point. A planet is a tiny disc, and the flickers from its many points cancel out. That is a good way to tell them apart.',
  ],
  perView: true,
  setup(app) { view = 'eye'; alt = 12; steady = false; mirror = 2.5; help = 'none'; blur = 1; long = false; two = false; wind = 0; restart(); app.rate(0); },
  views: [
    { id: 'eye', label: 'By eye', go: (a, i) => { view = 'eye'; a.engine.seeing.visible = false; a.options({ ground: true, atmosphere: true, orbits: false, bodyNames: false, starNames: false, constellations: false, constellationNames: false, limitMag: 5.5, deepSky: true, galaxy: true, only: null }); a.engine.stars.twinkle = steady ? 0 : 1; aim(a, i); chart(a); } },
    { id: 'scope', label: 'In a big telescope', go: (a, i) => {
      view = 'scope'; restart(); a.engine.seeing.visible = true; a.engine.seeing.size = 3.4; chart(a);
      a.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4, deepSky: false, galaxy: false });
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'The picture', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 7.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i);
    } },
  ],
  controls: (app) => (view === 'eye' ? [
    { type: 'slider', id: 'alt', label: 'How high Sirius stands', min: 4, max: 50, step: 1, get: () => alt, set: (v) => { alt = v; aim(app, true); chart(app); }, format: (v) => `${v}°` },
    { type: 'readout', id: 'air', label: 'Air in the way', value: () => `${n(airmass(alt))} times as much as straight up. Its light flickers by about ${Math.round(flicker(alt, false) * 100)}%` },
    { type: 'toggle', id: 'steady', label: 'Take the air’s stirring away', get: () => steady, set: (v) => { steady = v; app.engine.stars.twinkle = v ? 0 : 1; chart(app); } },
    { type: 'readout', id: 'colour', label: 'Why it flashes in colours', value: () => 'Air bends blue light slightly more than red, so the colours take slightly different ways down, and flicker out of step. Bright Sirius does it so strongly that people report it as a strange light' },
    { type: 'readout', id: 'try', label: 'Try it yourself', value: () => 'On a clear night, compare a bright planet with a star about as high. The steady one is the planet' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The stars are where they stand on a December evening at 20° north. How much they flicker follows a simple rule, with made-up wobbles. Real nights differ a lot, and a wind high up makes it worse' },
  ] : [
    { type: 'choice', id: 'help', label: 'What helps?', options: [{ value: 'none', label: 'Nothing: just look up through the air' }, { value: 'bend', label: 'A mirror that bends to undo the blur' }, { value: 'space', label: 'Going above the air, to space' }], get: () => help, set: (v) => { help = v as typeof help; restart(); } },
    { type: 'choice', id: 'mirror', label: 'Width of the telescope', options: [['0.1', '10 cm: in a back garden'], ['0.5', '50 cm'], ['1', '1 m'], ['2.5', '2.5 m: about as big as Hubble']].map(([value, label]) => ({ value: value!, label: label! })), get: () => String(mirror), set: (v) => { mirror = Number(v); restart(); } },
    { type: 'toggle', id: 'two', label: 'Look at two stars, very close together', get: () => two, set: (v) => { two = v; restart(); } },
    { type: 'toggle', id: 'long', label: 'Leave the camera open', get: () => long, set: (v) => { long = v; restart(); } },
    { type: 'slider', id: 'blur', label: 'How bad the air is', min: 0.5, max: 1.5, step: 0.1, get: () => blur, set: (v) => { blur = v; restart(); }, format: (v) => `${v < 0.75 ? 'Fine: the best mountain tops' : v < 1.15 ? 'Good' : 'Ordinary'} (${v.toFixed(1)}″)` },
    { type: 'readout', id: 'sharp', label: 'Finest detail', value: () => { const s = sharpest(mirror), b = help === 'none' ? Math.hypot(s, blur) : s; return `${n(b)} second${n(b) === '1' ? '' : 's'} of arc${help === 'none' && blur > 2 * s ? `. Without the air it would be ${n(s)}, some ${n(blur / s)} times finer` : help === 'bend' ? ' at best, in the bright core. Some light still leaks into a haze' : ''}`; } },
    { type: 'readout', id: 'why', label: 'What you are seeing', value: () => (help === 'space' ? 'No air, so nothing moves. This is as sharp as light itself allows, faint rings and all' : help === 'bend' ? 'A sensor watches a star, or a spot that a laser lights up high in the sky. It measures the wrinkles in the light, and a thin mirror is pushed into the opposite shape, over and over, faster than the air can change. One in Chile has 1,170 push-points' : `Still air comes in patches about ${n(patch(blur) * 100)} cm wide. ${mirror > 3 * patch(blur) ? 'This telescope looks through many at once, and each makes its own image. So the star breaks into a swarm of dancing specks' : 'This telescope is about one patch wide, so the star stays whole, and just wanders and pulses'}`) },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The pictures are worked out from light passing through wrinkled air, with the wrinkles sized as measurements say. The picture is 2.1 seconds of arc wide, as wide as a small coin 2 km away, and is slowed down about 40 times. In real life, bending mirrors work best in infrared light, where the air is kinder' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; clock += dt;
    if (app.engine.travelling || f.t < next) return;
    if (view === 'eye') { next = f.t + 0.08; if (!steady) chart(app); return; }
    next = f.t + (app.engine.quality === 'low' ? 0.16 : 0.07); if (help === 'space' && shots > 0) return; wind += app.engine.quality === 'low' ? 0.36 : 0.16; expose(app); if (help === 'space') shots = 1;
  },
  labels: (app, f): Label[] => (view === 'eye' && !app.engine.travelling && f.site ? [{ key: 'tw-s', text: 'Sirius', dir: starPos(app.engine.catalog, app.engine.starIndex('Sirius')), kind: 'place', priority: 110, offset: 20 }] : []),
};
