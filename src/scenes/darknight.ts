import { covered, inShell, REACH, shellShare, shortBy, STEPS, SUNS } from '../core/darknight';
import { fromGalactic } from '../core/skylight';
import { skyView } from '../core/view';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

/** Where it opens: a few stars in, as an empty black sky looks broken. */
const OPEN = 3;
let steps = OPEN;
let playing = true;
let last = 0;
let drawn = -1;
let view = 'endless';
const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');

function chart(app: App): void {
  app.chart(view !== 'endless' ? null : { title: 'As you see farther', alt: 'The share of sky covered by stars climbs toward all of it, while each new shell of stars adds the same amount of light', height: 170, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: STEPS, cursor: steps, ticks: [0, 15, 30, 45], tick: (t) => (t ? `${t} steps out` : 'here'), rows: [
      { name: 'Sky covered by stars', color: '#f0c15a', value: covered, say: (v) => `${(v * 100).toFixed(0)}%`, range: [0, 1] },
      { name: 'Light from each new shell', color: '#8fc7ff', value: () => shellShare(5), say: () => 'always the same', range: [0, 0.16] }] }) });
}

export const darkNight: SceneDef = {
  id: 'dark-night', q: null, title: 'Why the night is dark', question: 'Why is the night sky dark?',
  answer: [
    'Because the universe has not been here forever. This puzzle is called Olbers’s paradox. If the universe were endless, unchanging, and always full of stars, then wherever you looked you would in the end be looking at a star. The whole sky, day and night, would blaze like the face of the Sun.',
    'Try it. Each shell of stars farther out looks fainter star by star, but it holds more of them, and the two cancel exactly. Every shell adds as much light as the last, and there is no end of shells.',
    'The way out is that light takes time. The universe is 13.8 billion years old, so light from farther than that has not arrived. There are far too few stars within reach to fill the sky. The darkness between the stars is the evidence that there was a beginning.',
    'People puzzled over this for centuries. One of the first to guess the answer in print was not an astronomer but the writer Edgar Allan Poe, in 1848.',
    'And in one sense every line of sight does end at something glowing: the hot fog of the young universe. Space has stretched that light until our eyes can’t see it. That is the scene called The oldest light.',
  ],
  perView: true,
  setup(app) {
    steps = OPEN; playing = true; drawn = -1;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [] });
  },
  views: [
    { id: 'endless', label: 'An endless universe', go: (a, i) => {
      view = 'endless'; drawn = -1;
      a.engine.darkNight.visible = true;
      a.options({ ground: false, atmosphere: false, stars: false, galaxy: false, deepSky: false, constellations: false });
      a.go(skyView(a.today, fromGalactic(120, 30), fromGalactic(0, 90), 60), i);
    } },
    { id: 'ours', label: 'The one we have', go: (a, i) => {
      view = 'ours'; drawn = -1;
      a.engine.darkNight.visible = false;
      a.options({ ground: false, atmosphere: false, stars: true, galaxy: true, deepSky: true });
      a.go(skyView(a.today, fromGalactic(120, 30), fromGalactic(0, 90), 60), i);
    } },
  ],
  controls: () => (view === 'endless' ? [
    { type: 'slider', id: 'steps', label: 'How far you can see', min: 0, max: STEPS, step: 0.1, get: () => steps, set: (v) => { steps = v; playing = false; }, format: (v) => (v < 0.5 ? 'nowhere yet' : `${v.toFixed(0)} step${v < 1.5 ? '' : 's'}`) },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'share', label: 'Sky covered', value: () => `${(covered(steps) * 100).toFixed(0)}%${covered(steps) > 0.95 ? '. There is no night left' : ''}` },
    { type: 'readout', id: 'shell', label: 'The latest shell', value: () => { const k = Math.max(1, Math.round(steps)); return steps < 1.5 ? 'A handful of stars' : `${num(inShell(k))} stars, against ${num(inShell(Math.max(1, Math.round(k / 2))))} in the one half as far. Each looks a quarter as bright, so the light comes out the same`; } },
    { type: 'readout', id: 'blaze', label: 'A sky all of star', value: () => `As bright as ${num(SUNS)} Suns. Earth would be as hot as the face of a star` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The stars here are absurdly crowded, to fill the sky within a few dozen steps. A typical line of sight goes ${REACH} steps before it meets one. The sums work the same however thinly they are spread: it only takes longer` },
  ] : [
    { type: 'readout', id: 'far', label: 'How far you would need to see', value: () => `About ${num(shortBy() / 1e12, 1)} trillion times farther than light has had time to come, before every line of sight met a star` },
    { type: 'readout', id: 'dust', label: 'Couldn’t dust hide the rest?', value: () => 'No. In an ageless universe the dust would soak up that light until it glowed as brightly as the stars' },
    { type: 'readout', id: 'stretch', label: 'Doesn’t the stretching of space help?', value: () => 'A little. It dims the farthest galaxies, but the short age of the universe does most of the work' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'This is the real sky. The distance is a rough sum, from the average number of stars in space. It could be out by ten times and the answer would be the same' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    if (playing && view === 'endless') steps = steps >= STEPS ? OPEN : Math.min(STEPS, steps + dt * STEPS / 20);
    app.engine.darkNight.steps = steps;
    const k = Math.round(steps * 4);
    if (k !== drawn) { drawn = k; chart(app); }
  },
};
