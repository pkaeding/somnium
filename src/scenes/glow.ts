import { called, classOf, glow, patch, peak, seenShare } from '../core/glow';
import { rainbow as tintOf } from '../core/spectrum';
import { bvToKelvin, kelvinToRgb, starPos } from '../core/stars';
import { kmToAu } from '../core/units';
import { add, addScaled, norm, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import { raDecToWorld } from '../core/frames';
import type { Label } from '../render/labels';
import { STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

let view = 'heat';
let kelvin = 5772;
let drawn = '';
/** Named stars, and their surface temperatures, K, rounded. */
const STARS = [['Betelgeuse', 3800], ['Aldebaran', 3900], ['Sun', 5772], ['Procyon', 6500], ['Sirius', 9900], ['Rigel', 12100], ['Bellatrix', 22000]] as const;
const ORION = ['Betelgeuse', 'Bellatrix', 'Rigel', 'Saiph', 'Alnitak', 'Alnilam', 'Mintaka'];
const hex = (c: Vec3): string => `#${c.map((v) => Math.round(255 * v ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')}`;
const LOW = 200, HIGH = 1600;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 20, X = (nm: number) => 8 + ((nm - LOW) / (HIGH - LOW)) * (w - 16), Y = (v: number) => foot - v * (foot - 8);
  for (let x = X(380); x < X(700); x++) { const nm = 380 + ((x - X(380)) / (X(700) - X(380))) * 320, c = tintOf(nm).map((v) => Math.round(255 * v)); g.fillStyle = `rgba(${c.join()},0.85)`; const y = Y(glow(nm, kelvin)); g.fillRect(x, y, 1.2, foot - y); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); for (let nm = LOW; nm <= HIGH; nm += 10) (nm === LOW ? g.moveTo : g.lineTo).call(g, X(nm), Y(glow(nm, kelvin))); g.stroke();
  g.fillStyle = '#b9b3a6'; g.textAlign = 'center'; g.fillText('ultraviolet', X(290), h - 7); g.fillText('what we see', X(540), h - 7); g.fillText('infrared: heat', X(1150), h - 7);
}
const chart = (app: App): void => app.chart(view === 'heat' ? { title: 'How much light of each colour', alt: `The light peaks at ${Math.round(peak(kelvin))} nanometres. ${Math.round(seenShare(kelvin) * 100)}% of it can be seen`, height: 130, lift: true, draw: graph } : null);
const where = (app: App, name: string): Vec3 => norm(starPos(app.engine.catalog, app.engine.starIndex(name)));

export const starColours: SceneDef = {
  id: 'why-stars-have-colours', q: null, title: 'Why stars have colours', question: 'Why are some stars red and others blue?',
  answer: [
    'Because of how hot they are. Anything hot glows. Warm it and it shines dull red; heat it more and it goes orange, then white, then blue-white. An old light bulb does the same thing on a dimmer. Physicists call it black-body radiation.',
    'So a red star is a cool one, and a blue star is a hot one: the opposite of the taps in your bathroom. You can read a star’s temperature from its colour, however far away it is.',
    'A hot star shines much harder too. Twice as hot means sixteen times as much light from every patch of its surface.',
  ],
  perView: true,
  setup(app) { view = 'heat'; kelvin = 5772; drawn = ''; app.rate(0); },
  views: [
    { id: 'heat', label: 'Heat a star', go: (a, i) => { view = 'heat'; drawn = ''; a.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, constellationNames: false, only: [], limitMag: 4, deepSky: false, galaxy: false }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'A star', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 7, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
    { id: 'orion', label: 'See it in Orion', go: (a, i) => { view = 'orion'; drawn = ''; a.engine.stage.balls = []; a.options({ orbits: false, bodyNames: false, starNames: false, constellations: true, constellationNames: false, ground: false, atmosphere: false, only: ['sun'], limitMag: 5.5, deepSky: false, galaxy: false }); a.go(skyView(a.today, norm(add(where(a, 'Betelgeuse'), where(a, 'Rigel'))), raDecToWorld(0, 90), 40), i); } },
  ],
  controls: (app) => (view === 'heat' ? [
    { type: 'slider', id: 'heat', label: 'Surface temperature', min: Math.log10(2500), max: Math.log10(35000), step: 0.005, get: () => Math.log10(kelvin), set: (v) => { kelvin = 10 ** v; app.refresh(); }, format: () => `${n(kelvin - 273)} °C` },
    { type: 'choice', id: 'star', label: 'Make it like', options: [{ value: '', label: 'My own' }, ...STARS.map(([s]) => ({ value: s, label: s === 'Sun' ? 'The Sun' : s }))], get: () => STARS.find((s) => Math.abs(s[1] - kelvin) < 1)?.[0] ?? '', set: (v) => { const s = STARS.find((x) => x[0] === v); if (s) kelvin = s[1]; app.refresh(); } },
    { type: 'readout', id: 'colour', label: 'Its colour', value: () => `${called(kelvin)}. Its light is strongest at ${Math.round(peak(kelvin)).toLocaleString('en-US')} nanometres${peak(kelvin) > 700 ? ', in the infrared' : peak(kelvin) < 380 ? ', in the ultraviolet' : ''}` },
    { type: 'readout', id: 'patch', label: 'Each patch of it shines', value: () => { const p = patch(kelvin); return p > 0.98 && p < 1.02 ? 'Just like the Sun' : p > 1 ? `${n(p)} times as hard as the Sun` : `${n(1 / p)} times less than the Sun`; } },
    { type: 'readout', id: 'eye', label: 'You could see', value: () => `${Math.round(seenShare(kelvin) * 100)}% of its light. The rest is infrared and ultraviolet` },
    { type: 'readout', id: 'kind', label: 'Its class', value: () => { const c = classOf(kelvin); return `${c[0]}. The classes run O, B, A, F, G, K, M, from hot to cool. ${c[2] >= 1 ? `About ${n(c[2])} in every 100 ordinary stars are like this` : `Only about one ordinary star in ${n(100 / c[2], 1)} is like this`}`; } },
    { type: 'readout', id: 'green', label: 'Why are there no green stars?', value: () => 'The Sun’s light is strongest in the green. But a star always gives out the colours on both sides as well, and all of them together look white' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The curve is the real law for a hot dark body, and stars come close to it. The ball keeps the same size and brightness here, or the hot ones would blind you. Its colour is made stronger than your eye would see' },
  ] : [
    { type: 'readout', id: 'look', label: 'Look', value: () => 'Betelgeuse, at one shoulder, is orange. Rigel, at the opposite foot, is blue-white. You can see the difference without a telescope. Give your eyes ten minutes in the dark' },
    { type: 'readout', id: 'two', label: 'Their temperatures', value: () => 'Betelgeuse is about 3,500 °C, and Rigel about 11,800 °C' },
    { type: 'readout', id: 'odd', label: 'Then why is the cool one so bright?', value: () => 'It is enormous. Each patch of Betelgeuse shines weakly, but there are so many patches. Put where the Sun is, it would swallow the Earth' },
    { type: 'readout', id: 'faint', label: 'Why do faint stars look white?', value: () => 'The part of your eye that works in dim light can’t tell colours apart. Binoculars bring the colours out' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Each star has the colour that goes with its measured light, a bit stronger than the eye sees it. The seven main ones are drawn bigger, so that the colour shows' },
  ]),
  tick(app, f) {
    app.engine.marks.marks = view === 'orion' && !app.engine.travelling ? ORION.map((s) => { const c = app.engine.catalog, i = app.engine.starIndex(s); return { pos: addScaled(f.eye, where(app, s), 10), color: hex(kelvinToRgb(bvToKelvin(c.bv[i]!))), px: s === 'Rigel' || s === 'Betelgeuse' ? 34 : 24 }; }) : [];
    if (view === 'heat') app.engine.stage.balls = [{ id: 'sun', pos: [0, 0.25, 0], r: 1, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9], tint: kelvinToRgb(kelvin) }];
    const key = `${view}/${kelvin}`; if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app): Label[] => (view === 'orion' && !app.engine.travelling ? ([['Betelgeuse', '3,500 °C'], ['Rigel', '11,800 °C'], ['Bellatrix', '21,700 °C']] as const).map(([s, t]) => ({ key: `gl-${s}`, text: `${s}: ${t}`, dir: starPos(app.engine.catalog, app.engine.starIndex(s)), kind: 'place', priority: 110, offset: 16 })) : []),
};
