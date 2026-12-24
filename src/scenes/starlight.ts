import { decode, ELEMENTS, SEEN, stretch } from '../core/spectrum';
import { SPECTRA } from '../data/spectra';
import { orbitView } from './solar';
import type { App } from '../ui/app';
import { drawSpectrum, type SpectrumLook } from '../ui/spectrum';
import type { SceneDef } from './types';

let name = 'Sun';
let element = ELEMENTS[0]!;
let beta = 0;
const star = () => SPECTRA.find((s) => s.name === name)!;
const show = (app: App): void => {
  const all = app.viewId === 'row';
  const look: SpectrumLook = {
    strips: (all ? SPECTRA : [star()]).map((s) => ({ label: s.name, flux: decode(s.name), strong: s.name === name })),
    element, beta: all ? 0 : beta, graph: !all,
  };
  const title = all ? 'Hottest at the top, coolest at the bottom' : `${name === 'Sun' ? 'Sunlight' : `Light of a star like ${name}`}, spread into its colours`;
  app.chart({ title, alt: `${title}, compared with ${element.name.toLowerCase()}`, height: all ? 460 : 230, lift: !all, draw: (c) => drawSpectrum(c, look) });
};
const go = (app: App, instant: boolean): void => {
  app.options({ orbits: false, enlarge: 1, bodyNames: false, starNames: false, constellations: false, only: ['sun'] });
  show(app);
  if (name === 'Sun') return app.go({ ...orbitView('sun', 0.03, 20, 8) }, instant);
  const t = app.engine.starTarget(app.engine.starIndex(name), name);
  app.go({ mode: 'orbit', target: t, dist: app.engine.minDistance(t) * 5, yaw: 0.6, pitch: 0.15, fov: 50 }, instant);
};

export const starlight: SceneDef = {
  id: 'starlight', q: null, title: 'What stars are made of', question: 'How do we know what stars are made of?',
  answer: [
    'Their light tells us. Spread starlight into a rainbow, its spectrum, and there are dark gaps in it, called absorption lines. Each kind of atom in the star’s outer layers soaks up its own exact set of colours, as personal as a fingerprint. Match the gaps to a gas glowing in a laboratory and you know that gas is there.',
    'In 1835 the philosopher Auguste Comte gave the chemistry of the stars as an example of something we could never know. Within 25 years Gustav Kirchhoff and Robert Bunsen had begun reading it from sunlight.',
    'Dark lines do not simply mean more of something. In 1925 Cecilia Payne worked out that heat decides which atoms can absorb, and that stars are nearly all hydrogen and helium. She was told it could not be right. It was.',
    'The same lines show movement. If a star or galaxy is moving away, the whole pattern slides toward red, which is called redshift, and by how much gives its speed. That is how we know the universe is expanding.',
    'One matching line proves little, because lines of different atoms can overlap. All the strong ones have to be there.',
  ],
  setup(app) {
    name = 'Sun';
    element = ELEMENTS[0]!;
    beta = 0;
    app.rate(1);
  },
  views: [
    { id: 'star', label: 'One star’s light', go },
    { id: 'row', label: 'From hot to cool', go },
  ],
  controls: (app) => [
    { type: 'choice', id: 'star', label: 'Star', options: SPECTRA.map((s) => ({ value: s.name, label: `${s.name}, type ${s.type}` })), get: () => name, set: (v) => { name = v; app.refreshView(); } },
    { type: 'choice', id: 'element', label: 'Compare with', options: ELEMENTS.map((e) => ({ value: e.id, label: e.name })), get: () => element.id, set: (v) => { element = ELEMENTS.find((e) => e.id === v)!; show(app); } },
    { type: 'readout', id: 'note', label: 'What to notice', value: () => element.note },
    { type: 'slider', id: 'speed', label: 'If it were moving', min: -5, max: 20, step: 0.1, get: () => beta * 100, set: (v) => { beta = v / 100; if (app.viewId !== 'star') app.showView('star'); else show(app); }, format: (v) => (Math.abs(v) < 0.05 ? 'standing still' : `${v > 0 ? 'away' : 'toward us'} at ${Math.abs(v).toFixed(1)}% of light speed`) },
    { type: 'readout', id: 'shift', label: 'Hydrogen’s red line', value: () => {
      const nm = 656.28 * stretch(beta);
      return Math.abs(beta) < 0.0005 ? 'At 656 millionths of a millimetre. Real stars near us move far too slowly to see a shift here' : `Moved from 656 to ${nm.toFixed(0)} millionths of a millimetre${nm > SEEN[1] ? ', too red to see' : ''}`;
    } },
    { type: 'readout', id: 'source', label: 'The light', value: () => 'Real measurements of stars of this type, averaged. In the coloured strip the gaps are drawn deeper than they are; the curve is true' },
  ],
};
