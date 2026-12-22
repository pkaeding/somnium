import { position } from '../core/ephemeris';
import { polePointing } from '../core/motion';
import { bestTonight, cameraFov, faintest, instrument, INSTRUMENTS, lightGain, moonWidths, PX_PER_DEGREE, type Best } from '../core/telescope';
import { DEG, kmToAu } from '../core/units';
import { len, norm, sub, type Vec3 } from '../core/vec';
import { skyView, type SurfaceView } from '../core/view';
import { BODY, type BodyId } from '../data/bodies';
import { DEEP, deepPos } from '../data/deepsky';
import { skyCircle } from '../render/lines';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Outer edge of Saturn's main rings. */
const RING_KM = 136775;
const NORTH = polePointing(2000);
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
interface Target { id: string; name: string; body?: BodyId; note: string }
const TARGETS: readonly Target[] = [
  { id: 'moon', name: 'The Moon', body: 'moon', note: 'The best first target there is. Look along the line between light and dark, where long shadows pick out the craters. A full Moon has no shadows and looks flat.' },
  { id: 'jupiter', name: 'Jupiter', body: 'jupiter', note: 'Up to four bright dots in a row beside it are its big moons, which Galileo saw in 1610. They move from hour to hour: speed up the clock and watch. Two dark belts cross the disc.' },
  { id: 'saturn', name: 'Saturn', body: 'saturn', note: 'Binoculars show only an oval. Any small telescope at 50 times or more shows the rings, tiny and sharp. Every 15 years or so they turn edge-on to us and all but vanish.' },
  { id: 'venus', name: 'Venus', body: 'venus', note: 'It has phases, like the Moon. It is blank white cloud, so the shape is all there is to see.' },
  { id: 'mars', name: 'Mars', body: 'mars', note: 'Small and disappointing except for a few months every two years, when Earth passes close by.' },
  { id: 'orion', name: 'Orion Nebula', note: 'A misty glow round a tight knot of four stars. One of the few nebulae that looks like something by eye.' },
  { id: 'andromeda', name: 'Andromeda Galaxy', note: 'An oval smudge with a bright middle. More power does not help: it is six Moons wide, and binoculars show it best.' },
  { id: 'pleiades', name: 'Pleiades', note: 'Made for binoculars: six or seven stars become dozens. A telescope is too narrow to show them all.' },
  { id: 'm13', name: 'Hercules Cluster', note: 'A round fuzz in binoculars. A big telescope starts to break it into hundreds of faint stars.' },
  { id: 'ring', name: 'Ring Nebula', note: 'A tiny grey smoke ring, the shell of a dead star. Far too small for binoculars.' },
];
let target = TARGETS[2]!;
let tool = instrument('small');
let eyes = true;
let memo: { key: string; best: Best | null } | null = null;

const place = (t: Target, ms: number): Vec3 => (t.body ? position(t.body, ms) : deepPos.get(t.id)!);
const ms = (app: App) => app.engine.clock.ms;
const dirNow = (app: App): Vec3 => norm(sub(place(target, ms(app)), position('earth', ms(app))));
const sizeDeg = (app: App): number => {
  if (!target.body) { const d = DEEP(target.id); return (2 * Math.atan(d.sizeLy / 2 / d.distLy)) / DEG; }
  return (2 * Math.asin(kmToAu(target.body === 'saturn' ? RING_KM : BODY[target.body].radiusKm) / len(sub(place(target, ms(app)), position('earth', ms(app)))))) / DEG;
};
const looking = (app: App) => (app.viewId === 'look' || app.viewId === 'close') && tool.id !== 'eyes';
const num = (x: number) => Number(x.toPrecision(2)).toLocaleString('en-US');
const best = (app: App): Best | null => {
  const key = `${target.id}/${app.location.lat}/${app.location.lon}/${app.today}`;
  if (memo?.key !== key) memo = { key, best: bestTonight((t) => place(target, t), app.location.lat, app.location.lon, app.today) };
  return memo.best;
};

/** Fit the camera to the round window, whatever the shape of the screen. */
function aim(app: App): number {
  if (!looking(app)) return tool.id === 'eyes' ? 60 : 48;
  const { width, height } = app.engine;
  // Life size: as much of the view as would cover this much of your sight.
  const field = app.viewId === 'close' ? Math.min(tool.field, app.eyepieceSize() / PX_PER_DEGREE / tool.power) : tool.field;
  return cameraFov(field, app.eyepieceSize(), Math.min(width, height));
}
function view(app: App): SurfaceView {
  const v = skyView(app.today, dirNow(app), NORTH, aim(app));
  return target.body ? { ...v, track: target.body } : v;
}
/** Eyes see almost no colour in faint things; cameras do. */
function dress(app: App): void {
  app.eyepiece(looking(app));
  const byEye = eyes && app.viewId !== 'find' && !target.body;
  const stars = target.id === 'pleiades' || target.id === 'm13';
  app.canvasFilter(byEye && !stars ? 'grayscale(0.88) brightness(0.6)' : '');
  app.engine.deepSky.glow = byEye && stars ? (target.id === 'm13' ? 0.35 : 0.12) : 1;
}

const eyepiece = (a: App, i: boolean): void => {
  a.options({ ground: false, atmosphere: false, orbits: false, enlarge: 1, constellations: false, constellationNames: false, starNames: false, bodyNames: tool.id === 'eyes', only: null, reach: tool.id === 'eyes' ? null : faintest(tool) });
  dress(a);
  a.go(view(a), i);
};

export const telescope: SceneDef = {
  id: 'telescope', q: null, title: 'Through a telescope', question: 'What would I see through a telescope?',
  answer: [
    'Less than the photographs, and more than you expect. Planets are small, sharp and startlingly real. Nebulae and galaxies are pale grey smudges, because the eye sees hardly any colour in faint light. Photographs add up minutes or hours of it.',
    'A telescope does two jobs. It gathers light, so faint things show up, and it magnifies. Gathering light matters more, so the width of the lens or mirror counts for far more than the power printed on the box.',
    'Binoculars are the best way to start: they show Jupiter’s moons, craters, star clusters and the Andromeda galaxy, and their wide view makes things easy to find.',
    'The circle is the true patch of sky each instrument shows. In a real eyepiece it would fill much more of your sight than it does on a screen, so “life size” shows just the middle, about as large as it would look from arm’s length. Real air makes the picture shimmer and blur, which is left out here, and so are the faintest stars. Many telescopes show things upside down or as in a mirror.',
  ],
  setup(app) {
    target = TARGETS.find((t) => t.id === 'saturn')!;
    tool = instrument('small');
    eyes = true;
    app.rate(1);
    app.engine.lines.set('scope-ring', { space: 'sky', color: '#f0c15a', alpha: 0.9, width: 2, pts: () => (app.viewId === 'find' ? skyCircle(dirNow(app), Math.max(1.2, tool.field / 2)) : []) });
  },
  views: [
    { id: 'look', label: 'The whole view', go: eyepiece },
    { id: 'close', label: 'The middle, life size', go: eyepiece },
    { id: 'find', label: 'Where to find it', go: (a, i) => {
      a.options({ ground: false, atmosphere: false, orbits: false, enlarge: 1, constellations: true, constellationNames: true, starNames: true, bodyNames: true, only: null, reach: null });
      dress(a);
      a.go(view(a), i);
    } },
  ],
  controls: (app) => {
    const again = () => app.showView(app.viewId === 'close' ? 'close' : 'look');
    return [
      { type: 'choice', id: 'target', label: 'Look at', options: TARGETS.map((t) => ({ value: t.id, label: t.name })), get: () => target.id, set: (v) => { target = TARGETS.find((t) => t.id === v)!; app.refreshView(); } },
      { type: 'choice', id: 'tool', label: 'With', options: INSTRUMENTS.map((t) => ({ value: t.id, label: t.label })), get: () => tool.id, set: (v) => { tool = instrument(v); again(); } },
      { type: 'toggle', id: 'eyes', label: 'As your eye sees it (off: as a camera does)', get: () => eyes, set: (v) => { eyes = v; dress(app); } },
      { type: 'readout', id: 'note', label: 'What to look for', value: () => target.note },
      { type: 'readout', id: 'size', label: 'How big it looks', value: () => {
        const s = sizeDeg(app);
        const m = moonWidths(s, tool);
        if (tool.id !== 'eyes' && s > tool.field * 1.05) return 'Too wide to fit in the view. Use less power';
        const as = target.id === 'saturn' ? 'With its rings, ' : '';
        return as + (m < 0.05 ? 'a point, with no width you could see' : Math.abs(m - 1) < 0.1 ? 'as wide as the Moon does by eye' : m < 1 ? `${num(m * 100)}% as wide as the Moon does by eye` : `${num(m)} times as wide as the Moon does by eye`);
      } },
      { type: 'readout', id: 'light', label: 'Light gathered', value: () => (tool.id === 'eyes' ? 'As much as your eye can, once used to the dark' : `${num(lightGain(tool))} times as much as your eye`) },
      { type: 'readout', id: 'tonight', label: 'In the next day', value: () => {
        const b = best(app);
        if (!b) return `Not well placed in the dark from ${app.location.name}`;
        const t = new Date(b.ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
        return `Highest in a dark sky from ${app.location.name} at ${t} UTC: ${Math.round(b.alt)}° up in the ${WINDS[Math.round(b.az / 45) % 8]}`;
      } },
    ];
  },
  tick(app) {
    // Stay fitted to the circle when the window changes shape.
    const v = app.engine.view;
    if (looking(app) && v.mode === 'surface' && app.eyepieceMoved()) v.fov = aim(app);
  },
  labels: (app) => (app.viewId === 'find' ? [{ key: 'scope', text: 'Look here', dir: dirNow(app), kind: 'place', priority: 99, offset: 26 }] : []),
};
