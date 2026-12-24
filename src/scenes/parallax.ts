import { position } from '../core/ephemeris';
import { polePointing } from '../core/motion';
import { coinKm, lyFromParallax, parallaxArcsec, swayed, swayLoop, widestDay } from '../core/parallax';
import { starDistPc, starPos } from '../core/stars';
import { AU_PER_PC } from '../core/units';
import { addScaled, norm, scale, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import { dayOfYear } from './sky';
import type { SceneDef } from './types';

const DAY = 86400000;
const NORTH = polePointing(2000);
const STARS: { name: string; label: string }[] = [
  { name: 'Rigil Kentaurus', label: 'Alpha Centauri' }, { name: 'Sirius', label: 'Sirius' }, { name: 'Procyon', label: 'Procyon' }, { name: 'Vega', label: 'Vega' },
  { name: 'Arcturus', label: 'Arcturus' }, { name: 'Aldebaran', label: 'Aldebaran' }, { name: 'Betelgeuse', label: 'Betelgeuse' },
];
const [MIN, MAX] = [1, 40000];
/** Where the star is drawn in the view from space, AU. Its true place would be hundreds of thousands. */
const DRAWN = 5;
let name = 'Sirius';
let sway = 20000;
const star = () => STARS.find((s) => s.name === name)!.label;
const pos = (app: App): Vec3 => starPos(app.engine.catalog, app.engine.starIndex(name));
const pc = (app: App) => starDistPc(app.engine.catalog, app.engine.starIndex(name));
const angle = (app: App) => parallaxArcsec(pc(app));
const near = (app: App): Vec3 => scale(norm(pos(app)), DRAWN);
const whole = (n: number, d = 2) => Number(n.toPrecision(d)).toLocaleString('en-US');

export const parallax: SceneDef = {
  id: 'parallax', q: null, title: 'Measuring the stars', question: 'How do we know how far away the stars are?',
  answer: [
    'By watching them sway. Hold up a thumb and blink one eye, then the other: it jumps against the background. Each year Earth carries us from one side of the Sun to the other, and the nearest stars jump in the same way. The smaller the jump, the farther the star. The jump is called parallax.',
    'The real sway is so small that nobody managed to measure it until 1838, when Friedrich Bessel caught the star 61 Cygni moving. Long before that, astronomers had looked, seen nothing, and taken it as a sign that Earth stands still. They could not believe the stars were that far away.',
    'Space telescopes now do this for well over a billion stars. For those too far away to sway measurably, astronomers compare how bright certain kinds of star look with how bright they are known to be, checked against nearby ones measured this way.',
    'Here the sway is made thousands of times too big, by the amount shown. Every star in view is treated the same, so the ones that move most really are the nearest.',
  ],
  setup(app) {
    name = 'Sirius';
    sway = 20000;
    const e = app.engine;
    app.rate(15 * DAY / 1000);
    const world = (pts: () => Vec3[]) => () => (app.viewId === 'space' ? pts() : []);
    const from = (ms: number): Vec3[] => { const p = position('earth', ms); const s = near(app); return [p, s, addScaled(s, norm(sub(s, p)), DRAWN * 0.9)]; };
    e.lines.set('loop', { space: 'sky', color: '#f0c15a', alpha: 0.9, width: 2, pts: () => (app.viewId === 'sky' ? swayLoop(pos(app), yearStart(app), sway) : []) });
    e.lines.set('sight', { space: 'world', color: '#f0c15a', alpha: 0.95, width: 2.5, pts: world(() => from(e.clock.ms)) });
    e.lines.set('sight2', { space: 'world', color: '#6f9bff', alpha: 0.7, width: 2, dashes: 40, pts: world(() => from(e.clock.ms + 182.6 * DAY)) });
    e.lines.set('star', { space: 'world', color: '#ffffff', alpha: 1, width: 3, pts: (f) => (app.viewId === 'space' ? circle(near(app), norm(sub(f.eye, near(app))), 0.09, { n: 24 }) : []) });
  },
  views: [
    { id: 'sky', label: 'The sky from Earth', go: (a, i) => {
      a.options({ ground: false, atmosphere: false, orbits: false, enlarge: 1, only: [], bodyNames: false, starNames: true, constellations: false, sway, limitMag: 6.5 });
      a.go(skyView(a.today, pos(a), NORTH, 34), i);
    } },
    { id: 'space', label: 'Why it happens', go: (a, i) => {
      a.options({ orbits: true, enlarge: 1, only: ['sun', 'earth'], bodyNames: true, starNames: false, constellations: false, sway: 1 });
      const s = near(a);
      a.time(widestDay(norm(s), a.today));
      a.rate(15 * DAY / 1000);
      // From above and to one side of the line to the star.
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'Between here and the star', pos: scale(s, 0.55), min: 0.5 }, dist: 10.5, yaw: Math.atan2(-s[2], s[0]) + Math.PI / 2, pitch: 0.85, fov: 50 }, i);
    } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'star', label: 'Star', options: STARS.map((s) => ({ value: s.name, label: s.label })), get: () => name, set: (v) => { name = v; app.refreshView(); } },
    { type: 'slider', id: 'sway', label: 'Exaggerate the sway', min: Math.log10(MIN), max: Math.log10(MAX), step: 0.01, get: () => Math.log10(sway), set: (v) => {
      sway = 10 ** v;
      if (app.viewId !== 'sky') app.showView('sky');
      app.options({ sway });
    }, format: () => (sway < 1.05 ? 'real' : `×${whole(sway)}`) },
    { type: 'slider', id: 'day', label: 'Day of the year', min: 0, max: 364, step: 1, get: () => dayOfYear(app.engine.clock.ms), set: (v) => { app.time(yearStart(app) + v * DAY); app.rate(0); }, format: (v) => new Date(Date.UTC(2026, 0, 1) + v * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) },
    { type: 'readout', id: 'angle', label: 'Real sway to each side', value: () => { const a = angle(app); return `${a.toFixed(a < 0.1 ? 4 : 3)} arcseconds: the width of a coin seen from ${whole(coinKm(a))} km away`; } },
    { type: 'readout', id: 'far', label: 'So its distance is', value: () => `3.26 ÷ ${angle(app).toFixed(angle(app) < 0.1 ? 4 : 3)} = ${whole(lyFromParallax(angle(app)), 3)} light-years` },
    { type: 'readout', id: 'scale', label: 'Drawing', value: () => (app.viewId === 'space' ? `${star()} is drawn ${whole((pc(app) * AU_PER_PC) / DRAWN)} times too close` : sway < 1.05 ? 'The real sway: far too small to see' : 'Real star positions, with Earth’s orbit made too wide') },
  ],
  labels: (app, f) => {
    if (app.viewId === 'space') return [{ key: 'star', text: star(), dir: sub(near(app), f.eye), kind: 'star', priority: 98, offset: 14 }];
    if (app.viewId !== 'sky' || f.view.mode !== 'surface') return [];
    return [{ key: 'swaying', text: star(), dir: swayed(pos(app), f.ms, sway), kind: 'place', priority: 99, offset: 12 }];
  },
};
const yearStart = (app: App) => Date.UTC(new Date(app.engine.clock.ms).getUTCFullYear(), 0, 1);
