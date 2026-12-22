import { AU_PER_LY } from '../core/units';
import { lerp } from '../core/vec';
import type { OrbitView, TargetRef } from '../core/view';
import { deepPos } from '../data/deepsky';
import { galaxiesWithin, type Family } from '../data/localgroup';
import { CENTRE, gal } from './galaxy';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const M31 = deepPos.get('andromeda')!;
const HOME = CENTRE.kind === 'point' ? CENTRE.pos : ([0, 0, 0] as const);
const MIDDLE: TargetRef = { kind: 'point', name: 'Between the two big galaxies', pos: lerp(HOME, M31, 0.5), min: 1e3 * AU_PER_LY };
const ANDROMEDA: TargetRef = { kind: 'point', name: 'Andromeda’s family', pos: M31, min: 1e5 * AU_PER_LY };
const [MIN, MAX] = [Math.log10(6e4), Math.log10(4.6e6)];
const round = (ly: number) => (ly >= 1e6 ? `${(ly / 1e6).toFixed(1)} million` : Number(ly.toPrecision(2)).toLocaleString('en-US'));

const show = (focus: Family | null, v: OrbitView) => (a: App, i: boolean) => { a.engine.localGroup.focus = focus; a.go(v, i); };

export const localGroup: SceneDef = {
  id: 'local-group', q: null, title: 'Our galaxy’s family', question: 'What is just outside our galaxy?',
  answer: [
    'A family of galaxies called the Local Group. Two are giants, the Milky Way and Andromeda, and each has a swarm of small companions. Nearly everything else in between is empty.',
    'Of all of these, most people can only ever see three without a telescope: the two Magellanic Clouds and Andromeda. Many of the rest are so faint that a few bright stars would outshine them, and were found only by counting stars in huge sky surveys.',
    'Gravity holds the group together. The Milky Way and Andromeda are drawing closer at about 110 km a second, and may merge many billions of years from now. Recent studies put the chance at about even.',
    'The places are measured. This is the list as it stood in 2012, and dozens more faint ones have been found since. Each small galaxy is a plain dot here, bigger for brighter ones, because at true brightness you would hardly see any of them.',
  ],
  setup(app) {
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, armNames: false });
    Object.assign(app.engine.localGroup, { visible: true, guides: true, families: true, names: true, reach: 10 ** MAX });
  },
  views: [
    { id: 'group', label: 'The whole family', go: show(null, gal(MIDDLE, 4.7e6, 40, 24)) },
    { id: 'ours', label: 'The Milky Way’s companions', go: show('mw', gal(CENTRE, 1.05e6, 215, 20)) },
    { id: 'theirs', label: 'Andromeda’s companions', go: show('m31', gal(ANDROMEDA, 1.5e6, 130, 20)) },
  ],
  controls: (app) => {
    const g = app.engine.localGroup;
    return [
      { type: 'slider', id: 'reach', label: 'Show galaxies within', min: MIN, max: MAX, step: 0.01, get: () => Math.log10(g.reach), set: (v) => { g.reach = 10 ** v; }, format: (v) => `${round(10 ** v)} light-years` },
      { type: 'readout', id: 'count', label: 'Known in that range, besides ours', value: () => { const n = galaxiesWithin(g.reach); return `${n} ${n === 1 ? 'galaxy' : 'galaxies'}`; } },
      { type: 'toggle', id: 'families', label: 'Colour by family: amber ours, blue Andromeda’s, white neither', get: () => g.families, set: (v) => { g.families = v; } },
      { type: 'toggle', id: 'guides', label: 'Distance rings, with a stem to each galaxy', get: () => g.guides, set: (v) => { g.guides = v; } },
      { type: 'toggle', id: 'names', label: 'Names of the small ones', get: () => g.names, set: (v) => { g.names = v; } },
    ];
  },
  labels: (app, f) => app.engine.localGroup.labels(f, (t) => app.select(t)),
};
