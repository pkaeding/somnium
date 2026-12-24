import { ARRAYS, blur, detail, EARTH_M, FIELD, Imager, looks, M87, N, NIGHT_H, pieces, ring, START_MS, toM87, up, WAVE_M, type Dish } from '../core/earthscope';
import { position, spin } from '../core/ephemeris';
import { surfaceNormal } from '../core/observer';
import { kmToAu } from '../core/units';
import { add, addScaled, lerp, scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

const ROUNDS = 120;
const TRUTH = ring();
let view = 'link';
let array = ARRAYS[2]!;
let hours = NIGHT_H;
let wide = 4;
let imager: Imager | null = null;
let heard = '';
let drawn = '';
const R = EARTH_M / 1000;
const list = () => pieces(array.dishes, hours);
/** A place on Earth, pulled half way to the eye. It looks the same, but the globe does not hide the lines. */
const spot = (app: App, d: Dish, eye: Vec3): Vec3 => lerp(add(position('earth', app.engine.clock.ms), scale(surfaceNormal(spin('earth', app.engine.clock.ms), d.lat, d.lon), kmToAu(R))), eye, 0.5);
const awake = (app: App) => array.dishes.filter((d) => up(d, app.engine.clock.ms));
const metres = () => 10 ** wide * 1000;
const kmText = (v: number) => Number(v.toPrecision(2)).toLocaleString('en-US');

/** Black, red, orange, white. The colours are made up: radio waves have none. */
function paint(g: CanvasRenderingContext2D, a: Float64Array, x: number, y: number, size: number): void {
  const top = Math.max(...a, 4e-4 * 3), c = document.createElement('canvas'); c.width = c.height = N;
  const k = c.getContext('2d')!, d = k.createImageData(N, N);
  a.forEach((v, i) => { const t = Math.max(0, v / top); d.data.set([Math.min(255, t * 2.1 * 255), Math.min(255, Math.max(0, t * 2.1 - 0.62) * 230), Math.min(255, Math.max(0, t * 2.1 - 1.3) * 260), 255], i * 4); });
  k.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, x, y, size, size);
}
function chart(app: App): void {
  const linked = view === 'link';
  const parts: { name: string; draw(g: CanvasRenderingContext2D, x: number, y: number, s: number): void }[] = [];
  if (linked) {
    const p = list();
    parts.push({ name: 'Pieces heard', draw: (g, x, y, s) => { g.fillStyle = '#0b0e15'; g.fillRect(x, y, s, s); g.fillStyle = '#8fc7ff'; const k = s / 2 / 1.05e10; for (const q of p) for (const f of [1, -1]) g.fillRect(x + s / 2 - f * q.u * k - 1, y + s / 2 - f * q.v * k - 1, 2, 2); } });
    const shown = p.length ? blur(imager!.image, 15) : new Float64Array(N * N).fill(5e-4); parts.push({ name: 'The picture', draw: (g, x, y, s) => paint(g, shown, x, y, s) });
    parts.push({ name: 'What is there', draw: (g, x, y, s) => paint(g, TRUTH, x, y, s) });
  } else {
    const b = blur(TRUTH, detail(metres()));
    parts.push({ name: 'With this dish', draw: (g, x, y, s) => paint(g, b, x, y, s) }, { name: 'What is there', draw: (g, x, y, s) => paint(g, TRUTH, x, y, s) });
  }
  app.chart({ title: linked ? 'A picture from pieces' : 'What a dish this size would see', alt: linked ? `${list().length} pieces collected by ${array.name}, the picture made from them, and the ring that is really there` : `The ring blurred to ${detail(metres()).toFixed(0)} micro-arcseconds, beside the ring itself`, height: linked ? 178 : 235, lift: true, draw: (c) => {
    const got = fitCanvas(c); if (!got) return;
    const { g, w, h } = got, m = parts.length;
    // On a phone held sideways, names go beside the pictures.
    if (h < 100) { const s = h - 4, each = w / m; parts.forEach((p, i) => { p.draw(g, i * each + 4, 2, s); g.fillStyle = '#d6d0c4'; g.textAlign = 'left'; p.name.split(' ').forEach((t, k, all) => g.fillText(t, i * each + s + 12, h / 2 + (k - (all.length - 1) / 2) * 14)); }); return; }
    const s = Math.min((w - 10 * (m + 1)) / m, h - 24), x0 = (w - s * m - 10 * (m - 1)) / 2;
    parts.forEach((p, i) => { const x = x0 + i * (s + 10); p.draw(g, x, 2, s); g.strokeStyle = 'rgba(236,230,216,0.3)'; g.strokeRect(x, 2, s, s); g.fillStyle = '#d6d0c4'; g.textAlign = 'center'; g.fillText(p.name, x + s / 2, s + 14); });
  } });
}

export const earthscope: SceneDef = {
  id: 'earth-telescope', q: null, title: 'An Earth-sized telescope', question: 'How do you photograph a black hole?',
  answer: [
    'With a telescope as big as the Earth. The black hole in the galaxy M87 is huge, but 55 million light-years away. Its ring of glowing gas looks as small as an orange on the Moon.',
    'The wider a telescope, the finer the detail it sees. For radio waves a millimetre long, seeing that ring takes one about as wide as our planet. Nobody can build that. But you can link dishes on different continents, and let the Earth’s turning move them about. This is called interferometry.',
    'Each pair of dishes hears one piece of the picture. As the Earth turns, the pairs swing round and collect more. Most of the picture is still missing, so computers look for one that fits every piece.',
    'In April 2017 the Event Horizon Telescope did this. There was too much data for the internet, so the disks went by plane. Those from the South Pole had to wait months for the winter to end. The first picture of a black hole was shown to the world in 2019.',
  ],
  perView: true,
  setup(app) {
    array = ARRAYS[2]!; hours = NIGHT_H / 2; wide = 4; heard = drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: ['sun', 'earth', 'moon'], deepSky: false, limitMag: 5 });
    app.canvasFilter('brightness(2.2)'); // M87 is opposite the Sun in April, so it sees the night side
    const L = app.engine.lines;
    for (let i = 0; i < 28; i++) L.set(`es-${i}`, { space: 'world', color: '#f0c15a', width: 1.8, alpha: 0.75, pts: (f) => {
      if (view !== 'link' || array.id === 'all') return [];
      const a = awake(app), pairs = a.flatMap((d, k) => a.slice(k + 1).map((e) => [d, e] as const)), p = pairs[i];
      return p ? [spot(app, p[0], f.eye), spot(app, p[1], f.eye)] : [];
    } });
    L.set('es-dish', { space: 'world', color: '#f0c15a', width: 3, alpha: 1, pts: () => (view === 'size' ? circle(addScaled(position('earth', app.engine.clock.ms), toM87, kmToAu(R * 1.05)), toM87, kmToAu(metres() / 2000)) : []) });
  },
  views: ([['link', 'Link the dishes'], ['size', 'How big must it be?']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = '';
    a.time(START_MS + (id === 'link' ? hours : 7) * 36e5);
    a.go({ mode: 'orbit', target: { kind: 'body', id: 'earth' }, dist: kmToAu(R) * (id === 'link' ? 6.2 : 7.2) * (a.engine.width < a.engine.height ? 1.35 : 1), yaw: Math.atan2(-toM87[2], toM87[0]), pitch: Math.asin(toM87[1]), fov: 45 }, i);
  } })),
  controls: (app) => (view === 'link' ? [
    { type: 'choice', id: 'array', label: 'Use', options: ARRAYS.map((a) => ({ value: a.id, label: a.name })), get: () => array.id, set: (v) => { array = ARRAYS.find((a) => a.id === v)!; } },
    { type: 'readout', id: 'text', label: 'About it', value: () => array.text },
    { type: 'slider', id: 'hours', label: 'Listen for', min: 0, max: NIGHT_H, step: 0.5, get: () => hours, set: (v) => { hours = v; app.time(START_MS + v * 36e5); }, format: (v) => `${v} hours` },
    { type: 'readout', id: 'on', label: 'Listening now', value: () => { const a = awake(app); return array.id === 'all' ? `${a.length} of ${array.dishes.length} dishes` : a.length ? `${a.map((d) => d.name).join(', ')}${a.length < array.dishes.length ? '. M87 is too low for the others' : ''}` : 'None. M87 is below everyone’s horizon'; } },
    { type: 'readout', id: 'pieces', label: 'Pieces heard', value: () => { const n = list().length; return n ? `${n}, one for each pair every 20 minutes. Longer lines give finer detail` : 'None. It takes two dishes to hear one'; } },
    { type: 'readout', id: 'fit', label: 'The picture', value: () => (!list().length ? 'Nothing to see but how bright it is' : imager && imager.rounds < ROUNDS ? 'Coming into focus' : imager && imager.kept < 12 ? 'Stripes and guesswork. Far too few pieces to tell what is there' : 'As good as these pieces allow. Anything finer needs a telescope wider than the Earth') },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The places, the turning Earth and the way of working are real, and the sums are done as you watch. But the ring is a made-up one of the right size, not the measured data, with a little crackle added. The real job was far harder, because air above each dish garbles the signal. The picture-maker is told that nothing bright lies far from the middle. Colours are added, and the night side of the Earth is brightened' },
  ] : [
    { type: 'slider', id: 'wide', label: 'A dish this wide', min: 2, max: 4.6, step: 0.02, get: () => wide, set: (v) => { wide = v; }, format: (v) => `${kmText(10 ** v)} km` },
    { type: 'readout', id: 'fine', label: 'Finest detail', value: () => { const d = detail(metres()), o = (d / looks(0.08, 3.844e8)) * 0.08; return `Something ${o < 1 ? `${kmText(o * 100)} cm` : `${kmText(o)} metres`} wide on the Moon`; } },
    { type: 'readout', id: 'see', label: 'Can it see the ring?', value: () => { const d = detail(metres()); return d > M87.ring * 1.6 ? 'No. It is one blurred spot' : d > M87.ring * 0.62 ? 'Only just. There is a dent where the hole should be' : d > 12 ? 'Yes. There is a ring, with a dark middle' : 'Yes, and sharply. This is bigger than the Earth, so it needs dishes in space'; } },
    { type: 'readout', id: 'real', label: 'Biggest there is', value: () => `The widest single dish on Earth is 500 metres across, in China. For waves this short, the biggest is 50 metres, in Mexico. It sees about ${kmText((2 * EARTH_M) / 50)} times less detail than one as wide as the Earth` },
    { type: 'readout', id: 'dark', label: 'What is the dark middle?', value: () => 'The black hole’s shadow: the part of the sky from which its gravity lets no light reach us. It is about 2.6 times as wide as the hole itself' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The blur is right for waves ${(WAVE_M * 1000).toFixed(1)} mm long. The ring is made up, at the measured size: ${M87.ring} millionths of an arcsecond. The picture is ${FIELD} across` },
  ]),
  tick(app, f) {
    if (view === 'link') {
      const key = `${array.id}/${hours}`;
      if (key !== heard) { heard = key; imager = new Imager(list(), TRUTH); }
      // A little each frame, so that you can watch it sharpen.
      if (imager!.rounds < ROUNDS) { imager!.step(); if (imager!.rounds % 6 === 0) drawn = ''; }
      if (drawn !== key) { drawn = key; chart(app); }
      app.engine.marks.marks = awake(app).map((d) => ({ pos: spot(app, d, f.eye), color: '#ffd98a', px: 16 }));
      return;
    }
    app.engine.marks.marks = [];
    if (drawn !== `size/${wide}`) { drawn = `size/${wide}`; chart(app); }
  },
  labels: (app, f): Label[] => (app.engine.travelling || view !== 'link' ? [] : awake(app).filter((d) => d.name).map((d) => ({ key: `es-${d.id}`, text: d.name, dir: sub(spot(app, d, f.eye), f.eye), kind: 'place' as const, priority: d.id === 'kitt' ? 90 : 110, offset: 8 }))),
};
