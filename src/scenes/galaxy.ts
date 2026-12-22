import { GAL_AXES_WORLD, galactocentricToWorld, SUN_GC } from '../core/frames';
import { atLocalSolarHour, firstTime } from '../core/search';
import { altAz, bodyFrame } from '../core/observer';
import { distanceCensus } from '../core/stars';
import { AU_PER_LY, AU_PER_PC, LY_PER_PC } from '../core/units';
import { addScaled, norm, scale, sub, type Vec3 } from '../core/vec';
import { deg, type OrbitView, type TargetRef } from '../core/view';
import { DEEP, deepTarget } from '../data/deepsky';
import type { App } from '../ui/app';
import { home } from './sky';
import type { SceneDef } from './types';

const GC: Vec3 = galactocentricToWorld([0, 0, 0]);
export const CENTRE: TargetRef = { kind: 'point', name: 'Galactic centre', pos: GC, min: 0.5 };
/** Puts the eye just above the Sun, looking at the galactic centre with the Sun out of shot. */
const BAND: TargetRef = { kind: 'point', name: 'Toward the centre', pos: addScaled(scale(norm(GC), 1000), GAL_AXES_WORLD[2], 60), min: 1 };
const SUN: TargetRef = { kind: 'body', id: 'sun' };
export const gal = (target: TargetRef, distLy: number, yaw: number, pitch: number, fov = 50): OrbitView =>
  ({ mode: 'orbit', target, dist: distLy * AU_PER_LY, yaw: deg(yaw), pitch: deg(pitch), fov, pole: 'galactic' });
const n0 = (n: number) => Math.round(n).toLocaleString('en-US');

const cache = new Map<string, ReturnType<typeof distanceCensus>>();
function census(app: App, limit: number, pc: number) {
  const k = `${limit}|${pc.toFixed(1)}`;
  let c = cache.get(k);
  if (!c) {
    if (cache.size > 200) cache.clear();
    cache.set(k, (c = distanceCensus(app.engine.catalog, limit, pc)));
  }
  return c;
}

/** From beside the Sun, looking away from it at something in the sky. */
const toward = (id: string, fov: number): OrbitView => {
  const t = deepTarget(DEEP(id));
  return { mode: 'orbit', target: { kind: 'point', name: 'Toward it', pos: scale(norm(t.pos), 1000), min: 1 }, dist: 1000 - 3, yaw: t.arrive!.yaw, pitch: t.arrive!.pitch, fov };
};

let limit = 6.5;
const setLimit = (app: App, v: number) => { limit = v; app.options({ limitMag: v }); app.engine.neighbourhood.limitMag = v; };
const SKY: [number, string][] = [[2.5, 'city centre'], [4, 'suburb'], [5, 'small town'], [6, 'countryside'], [9, 'perfectly dark site']];
export const visibleStars: SceneDef = {
  id: 'visible-stars', q: 12, title: 'Whose stars are they?', question: 'How many of the stars we see are in the Milky Way?',
  answer: [
    'All of them. Every single star you have ever seen with your own eyes belongs to our galaxy. From a perfectly dark place, both hemispheres together show about 9,000, out of 100 to 400 billion.',
    'The one thing you can see that is outside the galaxy is other galaxies: the Andromeda smudge in the north and the Magellanic Clouds in the south. There you see the blended glow of billions of stars, but no single one.',
    'Slide the sky from city to dark site and watch the count.',
  ],
  setup(app) {
    app.options({ orbits: false, starNames: true, bodyNames: false });
    app.engine.neighbourhood.visible = true;
    app.engine.neighbourhood.shellPc = 0;
    setLimit(app, 6.5);
  },
  views: [
    { id: 'sky', label: 'The sky from here', go: (a, i) => a.go({ mode: 'orbit', target: SUN, dist: 3, yaw: deg(150), pitch: deg(8), fov: 75, pole: 'galactic' }, i) },
    { id: 'out', label: 'The same stars from outside', go: (a, i) => a.go(gal(SUN, 62000, 200, 38), i) },
    { id: 'andromeda', label: 'The Andromeda smudge', go: (a, i) => a.go(toward('andromeda', 42), i) },
    { id: 'clouds', label: 'The Magellanic Clouds', go: (a, i) => a.go(toward('lmc', 60), i) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'limit', label: 'How dark is your sky?', min: 2, max: 6.5, step: 0.1, get: () => limit, set: (v) => setLimit(app, v), format: (v) => SKY.find(([m]) => v <= m)![1] },
    { type: 'readout', id: 'count', label: 'Stars visible, whole sky', value: () => n0(census(app, limit, 1).visible) },
    { type: 'readout', id: 'share', label: 'Of those, in the Milky Way', value: () => '100%' },
    { type: 'readout', id: 'frac', label: 'Share of the galaxy that is', value: () => `about 1 star in ${n0(2e11 / census(app, limit, 1).visible / 1e6)} million` },
    { type: 'toggle', id: 'deep', label: 'Nebulae, clusters and galaxies', get: () => app.engine.options.deepSky, set: (v) => app.options({ deepSky: v }) },
  ],
};

let shell = 100;
const setShell = (app: App, pc: number) => { shell = pc; app.engine.neighbourhood.shellPc = pc; };
export const neighbourhood: SceneDef = {
  id: 'neighbourhood', q: 13, title: 'Our neighbourhood', question: 'Are they all in our neighbourhood of the galaxy?',
  answer: [
    'Yes, overwhelmingly. Half of the stars you can see lie within a few hundred light-years, in a disc a hundred thousand light-years across. If the galaxy were a dinner table, your whole night sky would fit under a coin.',
    'The exceptions are monsters. Deneb is so luminous that it is easy to see from well over a thousand light-years away. That is a selection effect: bright stars can be seen from far off, so they are over-represented in our sky.',
    'Grow the amber shell and see how quickly it swallows nearly everything.',
  ],
  setup(app) {
    app.options({ orbits: false, bodyNames: false, armNames: true });
    setLimit(app, 6.5);
    app.engine.neighbourhood.visible = true;
    setShell(app, 100);
  },
  views: [
    { id: 'near', label: 'Close in', go: (a, i) => a.go(gal(SUN, 2600, 210, 24), i) },
    { id: 'galaxy', label: 'Against the whole galaxy', go: (a, i) => a.go(gal(SUN, 36000, 200, 50), i) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'shell', label: 'Shell around the Sun', min: 1, max: 3.6, step: 0.01, get: () => Math.log10(shell * LY_PER_PC), set: (v) => setShell(app, 10 ** v / LY_PER_PC), format: (v) => `${n0(10 ** v)} light-years` },
    { type: 'readout', id: 'share', label: 'Naked-eye stars inside it', value: () => { const c = census(app, 6.5, shell); return `${n0(c.within)} of ${n0(c.visible - c.unknown)} (${((100 * c.within) / (c.visible - c.unknown)).toFixed(0)}%)`; } },
    { type: 'readout', id: 'unknown', label: 'Left out', value: () => `${census(app, 6.5, shell).unknown} stars whose distance was not measured well enough` },
    { type: 'readout', id: 'area', label: 'Share of the galaxy\'s disc', value: () => { const f = 100 * (shell / 15300) ** 2; return `${f < 0.01 ? f.toFixed(4) : f.toFixed(2)}%`; } },
  ],
};

/** A dark hour when the galactic centre is as high as it gets. */
export function galaxyNight(from: number, lat: number, lon: number): number {
  const start = atLocalSolarHour(from, lon, 12);
  const alt = (ms: number, d: Vec3) => { const f = bodyFrame('earth', ms, lat, lon); return altAz(f, sub(d, f.origin)).alt; };
  let best = start;
  let high = -90;
  for (let day = 0; day < 365; day += 5) for (let h = 9; h <= 15; h += 1) {
    const t = start + day * 86400000 + h * 3600e3;
    if (alt(t, [0, 0, 0]) > -18) continue;
    const a = alt(t, GC);
    if (a > high) { high = a; best = t; }
  }
  // Refining is not worth it: the centre moves less than 15 degrees between samples.
  return firstTime(best, 600e3, 3600e3, () => true) ?? best;
}
export const milkyWayBand: SceneDef = {
  id: 'milky-way-band', q: 14, title: 'The cloudy stripe', question: 'What about the cloudy stripe in the sky: what part of the galaxy is that?',
  answer: [
    'It is the galaxy\'s disc, seen from inside. We live in a thin disc of stars. Look along it and you see countless stars stacked up into a glow. Look up out of it and you see only the nearby ones, against darkness.',
    'The brightest, fattest part, toward Sagittarius, is the direction of the centre, 27,000 light-years away. Opposite, toward Auriga and Orion, you are looking out through the thinner edge.',
    'The dark rifts are not gaps. They are clouds of dust in front of the light. Turn the dust off to see what they hide. Then choose “Leave the disc”: you fly out of the very same model, and the stripe becomes the spiral.',
  ],
  setup(app) {
    app.options({ orbits: false, starNames: false, bodyNames: false, armNames: true, constellationNames: true, constellations: false });
    app.time(galaxyNight(app.today, app.location.lat, app.location.lon));
    app.rate(0);
  },
  views: [
    { id: 'ground', label: 'From the ground', go: (a, i) => {
      const f = bodyFrame('earth', a.engine.clock.ms, a.location.lat, a.location.lon);
      const p = altAz(f, sub(GC, f.origin));
      a.go(home(a, p.az, Math.min(75, p.alt + 24), 92), i);
    } },
    { id: 'above', label: 'Leave the disc', go: (a, i) => a.go(gal(CENTRE, 92000, 188, 52), i) },
    { id: 'edge', label: 'Edge-on', go: (a, i) => a.go(gal(CENTRE, 78000, 180, 2.5), i) },
    { id: 'inside', label: 'Whole band, no horizon', go: (a, i) => a.go({ mode: 'orbit', target: BAND, dist: 1000, yaw: deg(180), pitch: 0, fov: 95, pole: 'galactic' }, i) },
  ],
  controls: (app) => [
    { type: 'toggle', id: 'dust', label: 'Dust', get: () => app.engine.options.dust, set: (v) => app.options({ dust: v }) },
    { type: 'toggle', id: 'plane', label: 'Line along the middle of the disc', get: () => app.engine.options.galacticLine, set: (v) => app.options({ galacticLine: v }) },
    { type: 'toggle', id: 'names', label: 'Names', get: () => app.engine.options.constellationNames, set: (v) => app.options({ constellationNames: v, armNames: v }) },
    { type: 'readout', id: 'model', label: 'What is real here', value: () => 'The shape, size, arms and our place in it follow measurements. The individual clouds are invented.' },
  ],
  labels: (app, f) => (app.engine.options.constellationNames && Math.abs(f.eyeGc[2]) < 1 ? [{ key: 'gc-in', text: 'toward the galactic centre', dir: sub(GC, f.eye), kind: 'place' as const, priority: 98, offset: 6 }] : []),
};

const star = (app: App, name: string) => app.engine.starTarget(app.engine.starIndex(name), name);
let stop = 0;
const visit = (id: string, look: Partial<OrbitView> = {}) => (a: App, i: boolean) => {
  const target = deepTarget(DEEP(id));
  a.engine.go({ mode: 'orbit', target, ...target.arrive!, fov: 50, ...look }, { instant: i });
};
/** Somewhere beyond an object, looking back past it at the Milky Way. */
const lookBack = (id: string, distLy: number): OrbitView => {
  const target = deepTarget(DEEP(id));
  return { mode: 'orbit', target, dist: distLy * AU_PER_LY, yaw: target.arrive!.yaw + Math.PI + 0.16, pitch: -target.arrive!.pitch + 0.1, fov: 50 };
};
/** Ordered outward from home. */
export const TOUR: { name: string; text: string; go(app: App, i: boolean): void }[] = [
  { name: 'Alpha Centauri', text: 'The nearest naked-eye star, 4.3 light-years off. At the speed of the fastest probe yet launched, the trip would take thousands of years.', go: (a, i) => a.engine.go({ mode: 'orbit', target: star(a, 'Rigil Kentaurus'), dist: 0.05, yaw: 0.5, pitch: 0.2, fov: 50 }, { instant: i }) },
  { name: 'The Pleiades', text: 'Over a thousand young stars born together about 100 million years ago, when dinosaurs were already old. Fly around: it is a real cluster in space, not a chance line-up. The blue haze is dust, lit by the stars.', go: visit('pleiades') },
  { name: 'Betelgeuse', text: 'A dying red supergiant in Orion. Put it where the Sun is and Earth would be inside it. It will explode, perhaps within 100,000 years.', go: (a, i) => { const t = star(a, 'Betelgeuse'); a.engine.go({ mode: 'orbit', target: t, dist: (t.kind === 'point' ? t.min : 1) * 2.6, yaw: 0.8, pitch: 0.1, fov: 50 }, { instant: i }); } },
  { name: 'The Helix Nebula', text: 'What a star like the Sun leaves behind. It has puffed its outer layers into space, and the hot cinder in the middle, only a few times the size of Earth, makes them glow. Our Sun will do this in about 7 or 8 billion years.', go: visit('helix') },
  { name: 'The Orion Nebula', text: 'The fuzzy middle “star” of Orion’s sword: a cloud 24 light-years across where new stars are switching on. Four hot ones in the middle light up the rest. With your own eyes it is grey, but a long exposure shows these colours.', go: visit('orion') },
  { name: 'The Crab Nebula', text: 'The remains of a star that people in China saw explode in 1054, bright enough to see by day. It is still flying apart at 1,500 km a second. The dot in the middle is a neutron star: more than the Sun’s mass in a ball the size of a city.', go: visit('crab') },
  { name: 'Cygnus X-1', text: 'A black hole of 21 Suns, too small to see from here, circling a blue supergiant every 5.6 days. It pulls in gas from the star, which heats up and shines in X-rays. Zoom in to find the hole itself, about 125 km across.', go: visit('cyg-x1', { yaw: -1.2, pitch: 0.35 }) },
  { name: 'The Carina Nebula', text: 'One of the greatest star factories in the galaxy, 300 light-years across. Many of its stars have dozens of times the mass of the Sun, and will be gone in a few million years.', go: visit('carina') },
  { name: 'Omega Centauri', text: 'About 10 million stars in one ball, most of them around 12 billion years old. From a planet near its middle the night would never be truly dark. From Earth all this is a single fuzzy star.', go: visit('omega-cen') },
  { name: 'The galactic centre', text: 'The hub of the galaxy, 27,000 light-years from home, where stars are packed hundreds of thousands of times more densely than around the Sun. Dust hides it from our eyes; infrared and radio telescopes see through.', go: (a, i) => a.go(gal(CENTRE, 26000, 160, 26), i) },
  { name: 'Sagittarius A*', text: 'At the very middle: a black hole of 4 million Suns. The black disc is its shadow, 2.6 times wider than the hole. The arch above it is the far side of the glowing gas, its light bent over the top. The gas on one side is brighter because it is rushing toward you.', go: visit('sgr-a', { yaw: 0.9, pitch: 0.11, pole: 'galactic' }) },
  { name: 'Above the disc', text: 'Our whole sky is one crumb of this. The Sun takes about 230 million years to go round once: one lap ago, the first dinosaurs were appearing.', go: (a, i) => a.go(gal(CENTRE, 105000, 188, 78), i) },
  { name: 'The Large Magellanic Cloud', text: 'A small galaxy 163,000 light-years away. The bright pink knot is the Tarantula Nebula. In 1987 a star exploded near it, the closest supernova seen since the telescope was invented.', go: visit('lmc') },
  { name: 'Andromeda', text: 'The nearest big galaxy, 2.5 million light-years away and wider than our own bright disc. The two are drawing together and may merge billions of years from now. Seen from Earth on a dark night, all of this is one faint smudge.', go: visit('andromeda') },
  { name: 'Looking back', text: 'Home, from just behind Andromeda. The small patch beyond it is the Milky Way: every star you have ever seen, every place on this tour until the Magellanic Cloud, and everybody who ever lived.', go: (a, i) => a.engine.go(lookBack('andromeda', 330000), { instant: i }) },
];
export const grandTour: SceneDef = {
  id: 'grand-tour', q: 15, title: 'Grand tour', question: 'What other cool things could I see if I could zoom around the galaxy?',
  answer: ['Real places at their real positions. Pick a stop, and between stops drag to look around and scroll to move in and out.'],
  setup(app) {
    stop = 0;
    app.options({ orbits: false, starNames: true, armNames: true });
  },
  views: [{ id: 'stop', label: 'Current stop', go: (a, i) => TOUR[stop]!.go(a, i) }],
  controls: (app) => {
    const to = (n: number) => { stop = (n + TOUR.length) % TOUR.length; TOUR[stop]!.go(app, false); };
    return [
      { type: 'choice', id: 'stop', label: 'Stop', options: TOUR.map((t, i) => ({ value: String(i), label: `${i + 1}. ${t.name}` })), get: () => String(stop), set: (v) => to(Number(v)) },
      { type: 'buttons', id: 'step', label: '', actions: [{ id: 'prev', label: 'Previous', run: () => to(stop - 1) }, { id: 'next', label: 'Next stop', run: () => to(stop + 1) }] },
      { type: 'readout', id: 'text', label: 'What you are looking at', value: () => TOUR[stop]!.text },
    ];
  },
};
export const SUN_LY_FROM_CENTRE = (-SUN_GC[0] * 1000 * AU_PER_PC) / AU_PER_LY;
