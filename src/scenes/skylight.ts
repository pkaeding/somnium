import { fromGalactic } from '../core/skylight';
import { skyView } from '../core/view';
import type { Vec3 } from '../core/vec';
import { BANDS } from '../data/skylight';
import type { App } from '../ui/app';
import { drawStrips, type SkyStrip } from '../ui/strips';
import type { SceneDef } from './types';

let band = BANDS[4]!;
let share = 0.35;
let lines = true;
const size = (m: number): string => (m >= 1e-2 ? `${(m * 100).toFixed(0)} centimetres` : m >= 1e-4 ? `${Number((m * 1000).toPrecision(2))} millimetres` : m >= 1e-7 ? `${Number((m * 1e6).toPrecision(2))} thousandths of a millimetre` : m >= 1e-9 ? `${(m * 1e9).toFixed(0)} millionths of a millimetre` : 'a trillionth of a millimetre or so');

const look = (dir: Vec3, fov: number) => (app: App, instant: boolean): void => {
  app.chart(null);
  app.engine.skylight.visible = true;
  app.options({ constellations: lines, constellationNames: lines });
  app.go(skyView(app.today, dir, fromGalactic(0, 90), fov), instant);
};
/** All eight, each filled in as its picture arrives. */
function strips(app: App): void {
  const rows: SkyStrip[] = BANDS.map((b) => ({ name: b.name, strong: b.id === band.id, picture: null }));
  const draw = () => app.chart({ title: 'The whole Milky Way, unrolled', alt: 'The Milky Way in eight kinds of light, one strip each, from radio at the top to gamma rays at the bottom', height: 560, lift: false, draw: (c) => drawStrips(c, rows) });
  draw();
  BANDS.forEach((b, i) => app.engine.skylight.picture(b.id).then((p) => { rows[i]!.picture = p; if (app.scene?.id === 'other-light' && app.viewId === 'all') draw(); }).catch((e: Error) => app.toast(e.message)));
}
const pick = (app: App, i: number): void => { band = BANDS[i]!; app.engine.skylight.band = band.id; if (app.viewId === 'all') strips(app); };

export const skylight: SceneDef = {
  id: 'other-light', q: null, title: 'The sky in other light', question: 'What would the sky look like with different eyes?',
  answer: [
    'Almost unrecognisable. Light comes in a huge range of wavelengths, and our eyes catch a sliver of it. Radio waves, infrared, X-rays and gamma rays are all light too, and each one shows different things: cold gas, warm dust, million-degree gas, the edges of black holes.',
    'Drag through them. The constellations stay put, so you can see that this is the same sky, in the same place, all the time.',
    'Our air blocks most of it. That is good for living things, and a nuisance for astronomers, so many of these maps had to be made from space.',
    'Every picture is measured. The colours are not, since there is no true colour for light nobody can see: brighter just means more of it, on a scale that brings out the faint parts.',
  ],
  setup(app) {
    band = BANDS[4]!;
    share = 0.35;
    lines = true;
    app.rate(0);
    app.options({ ground: false, atmosphere: false, orbits: false, bodyNames: false, starNames: false, deepSky: false, only: [] });
    app.engine.skylight.band = band.id;
  },
  views: [
    { id: 'middle', label: 'Toward the galaxy’s middle', go: look(fromGalactic(0, 0), 70) },
    { id: 'orion', label: 'Toward Orion', go: look(fromGalactic(206, -18), 60) },
    { id: 'all', label: 'All eight together', go: (a, i) => { look(fromGalactic(0, 0), 70)(a, i); a.options({ constellations: false, constellationNames: false }); strips(a); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'band', label: 'Kind of light', min: 0, max: BANDS.length - 1, step: 1, get: () => BANDS.indexOf(band), set: (v) => pick(app, Math.round(v)), format: () => band.name },
    { type: 'readout', id: 'shows', label: 'What it shows', value: () => band.shows },
    { type: 'slider', id: 'share', label: 'Keep the sky by eye on the left', min: 0, max: 1, step: 0.01, get: () => share, set: (v) => { share = v; }, format: (v) => (v === 0 ? 'none' : `${Math.round(v * 100)}%`) },
    { type: 'toggle', id: 'lines', label: 'Constellations', get: () => lines, set: (v) => { lines = v; app.options({ constellations: v, constellationNames: v }); } },
    { type: 'readout', id: 'wave', label: 'Length of one wave', value: () => `About ${size(band.metres)}: ${band.like}` },
    { type: 'readout', id: 'ground', label: 'Does it reach the ground?', value: () => band.ground },
    { type: 'readout', id: 'source', label: 'Measured by', value: () => band.source },
    { type: 'readout', id: 'strips', label: 'In the strips', value: () => 'The galaxy’s middle is at the centre, and the two ends join up behind you' },
  ],
  tick(app) {
    const [a, b] = app.clearSpan();
    app.engine.skylight.split = share === 0 ? 0 : (a + share * (b - a)) / app.engine.width;
  },
};
