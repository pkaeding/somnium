import { apartSpeed, H0_MLY, medianRate, place, PLACES, yearsUntil } from '../core/expansion';
import { len, scale, sub } from '../core/vec';
import { SUPERNOVAE } from '../data/supernovae';
import { AU_PER_MLY } from '../render/expansion';
import type { App } from '../ui/app';
import { drawHubble } from '../ui/hubble';
import { gal } from './galaxy';
import type { SceneDef } from './types';

const [MIN, MAX] = [0.7, 1.5];
let stay = 'home';
let running = false;
const num = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US');
const layer = (app: App) => app.engine.expansion;

const view = (dist: number, yaw: number, pitch: number) => {
  const p = place(stay);
  return gal({ kind: 'point', name: p.name, pos: scale(p.pos, AU_PER_MLY), min: 2 * AU_PER_MLY }, dist * 1e6, yaw, pitch);
};
function open(app: App): void {
  running = false;
  layer(app).centre = place(stay).pos;
  app.chart(null);
  layer(app).names = app.viewId !== 'proof';
}

export const expansion: SceneDef = {
  id: 'expansion', q: null, title: 'The expanding universe', question: 'Is the universe really getting bigger?',
  answer: [
    'Yes. Distant galaxies are all moving away from us, and the farther off they are, the faster they go: twice as far, twice as fast. This is the Hubble–Lemaître law. It is just what you would see if space itself were stretching everywhere at once.',
    'It does not mean we are at the centre. Stay with any other galaxy and it looks the same from there. Think of raisins in rising dough: every raisin sees all the others move off, and none is in the middle.',
    'Things held together do not stretch. Gravity wins inside galaxies and clusters, so you, the solar system and the Milky Way are not growing. Andromeda is even coming toward us.',
    'Run it backwards and everything was closer together, hotter and denser. About 13.8 billion years ago it was all packed tightly: the Big Bang. That was not an explosion at one spot. It happened everywhere.',
    'Every dot on the map is a real galaxy, about 43,000 of them. The flat gap through the middle is not a real void. It is where the stars and dust of our own Milky Way block the view, and radio telescopes have found plenty of galaxies hiding there. The map thins out with distance only because faint galaxies are harder to see.',
  ],
  setup(app) {
    stay = 'home';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, armNames: false, deepSky: false, galaxy: false, stars: false, only: [] });
    Object.assign(layer(app), { visible: true, scale: 1 });
    app.engine.maxDist = 4000 * AU_PER_MLY;
    layer(app).load().catch((e: Error) => app.toast(e.message));
  },
  views: [
    { id: 'map', label: 'The map', go: (a, i) => { open(a); a.go(view(1250, 40, 32), i); } },
    { id: 'inside', label: 'From inside', go: (a, i) => { open(a); a.go({ ...view(60, 20, 12), fov: 70 }, i); } },
    { id: 'proof', label: 'The evidence', go: (a, i) => {
      open(a);
      a.chart({ title: 'Each dot is an exploding star: farther means faster', alt: 'Graph of speed against distance for 554 exploding stars, rising in a straight line', height: 330, lift: true, draw: drawHubble });
      a.go(view(1900, 40, 32), i);
    } },
  ],
  controls: (app) => {
    const g = layer(app);
    return [
      { type: 'slider', id: 'size', label: 'Distances between galaxies', min: MIN, max: MAX, step: 0.005, get: () => g.scale, set: (v) => { running = false; g.scale = v; }, format: (v) => (Math.abs(v - 1) < 0.004 ? 'as now' : `×${v.toFixed(2)}`) },
      { type: 'buttons', id: 'run', label: 'Let it run', actions: [
        { id: 'go', label: 'Stretch', run: () => { g.scale = 1; running = true; } },
        { id: 'now', label: 'Back to now', run: () => { running = false; g.scale = 1; } },
      ] },
      { type: 'readout', id: 'when', label: 'That is', value: () => { const t = yearsUntil(g.scale); return Math.abs(g.scale - 1) < 0.004 ? 'Today' : `${num(Math.abs(t))} billion years ${t > 0 ? 'from now' : 'ago'}`; } },
      { type: 'choice', id: 'stay', label: 'Stay with', options: PLACES.map((p) => ({ value: p.id, label: p.name })), get: () => stay, set: (v) => { stay = v; app.refreshView(); } },
      { type: 'readout', id: 'speeds', label: 'Seen from there, now', value: () => PLACES.filter((p) => p.id !== stay && ['home', 'virgo', 'perseus', 'coma', 'shapley'].includes(p.id))
        .map((p) => ({ p, d: len(sub(p.pos, place(stay).pos)) })).sort((a, b) => a.d - b.d).slice(0, 3)
        .map(({ p, d }) => `${p.name}, ${num(d)} million light-years off, leaving at ${num(apartSpeed(p.pos, place(stay).pos))} km/s`).join('. ') },
      { type: 'readout', id: 'rate', label: 'How fast', value: () => `The exploding stars give ${medianRate(SUPERNOVAE, 200).toFixed(0)} km/s more for every extra million light-years. Other methods give 20 to 23, and nobody yet knows why they disagree. This map uses ${H0_MLY.toFixed(1)}` },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Directions are measured. Distances on the map are worked out from speed, so crowded clusters are smeared into streaks that point at us. The drawing stretches everything alike, clusters too, which real ones would resist. The graph uses distances measured separately, from how bright each exploding star looked' },
    ];
  },
  tick(app, f) {
    if (!running) return;
    const g = layer(app);
    g.scale = Math.min(MAX, g.scale + f.dt * 0.06);
    if (g.scale >= MAX) running = false;
  },
  labels: (app, f) => layer(app).labels(f),
};
