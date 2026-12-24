import { away, CIRCLERS, FAR_PC, speed, spot, spotAt, weigh } from '../core/heart';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const WIDE = 1.5 / 0.5, NEAR = 27;
let view = 'all';
let year = 2002;
let star = CIRCLERS[0]!;
let running = true;
let last = 0;
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const zoom = () => (view === 'near' ? NEAR : WIDE);
const put = (p: Vec3): Vec3 => onStage([p[0] * zoom(), p[1] * zoom(), p[2] * zoom()]);
const shown = () => (view === 'near' ? CIRCLERS.slice(0, 1) : CIRCLERS);
const mine = () => (view === 'near' ? CIRCLERS[0]! : star);

export const heart: SceneDef = {
  id: 'middle-of-the-galaxy', q: null, title: 'The middle of the Galaxy', question: 'What is in the middle of our galaxy?',
  answer: [
    'Something with the weight of four million Suns, in a space smaller than the path of Mercury. It gives almost no light. It can only be a black hole. Its name is Sagittarius A*, said “A star”.',
    'We know because of the stars around it. For thirty years, two teams of astronomers photographed them again and again, and saw them race round a spot where there was nothing to see.',
    'These are those stars, on their real paths. In 2020 the leaders of the two teams, Andrea Ghez and Reinhard Genzel, shared a Nobel Prize for it.',
  ],
  perView: true,
  setup(app) {
    view = 'all'; year = 2002; star = CIRCLERS[0]!; running = true;
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 3 });
    const L = app.engine.lines;
    CIRCLERS.forEach((c, i) => {
      L.set(`he-p${i}`, { space: 'world', color: i ? '#8fb8ff' : '#f0c15a', width: 1.2, alpha: i ? 0.3 : 0.65, pts: () => (shown().includes(c) ? Array.from({ length: 241 }, (_, k) => put(spotAt(c, (k * Math.PI) / 120))) : []) });
      L.set(`he-t${i}`, { space: 'world', color: i ? '#cfe0ff' : '#ffe08a', width: 2.6, alpha: 0.9, trail: true, pts: () => (shown().includes(c) ? Array.from({ length: 41 }, (_, k) => put(spot(c, year - (view === 'near' ? 0.5 : 3) * (1 - k / 40)))) : []) });
    });
    L.set('he-x', { space: 'world', color: '#ff7a6b', width: 1.6, alpha: 0.9, pts: () => (view === 'all' ? circle([0, 0, 0], [0, 0, 1], 0.05).map(onStage) : []) });
    L.set('he-sun', { space: 'world', color: '#8ff0b0', width: 1.8, alpha: 0.9, pts: () => (view === 'near' ? circle([0, 0, 0], [0, 0, 1], (30.1 / FAR_PC) * NEAR).map(onStage) : []) });
  },
  views: ([['all', 'The racing stars'], ['near', 'The close shave']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => { view = id; year = id === 'near' ? 2017.6 : 2002; star = CIRCLERS[0]!; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The middle', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } })),
  controls: (app) => [
    { type: 'slider', id: 'year', label: 'Year', min: 1992, max: 2050, step: 0.05, get: () => year, set: (v) => { year = v; running = false; }, format: (v) => String(Math.floor(v)) },
    { type: 'toggle', id: 'run', label: 'Let the years pass', get: () => running, set: (v) => { running = v; } },
    ...(view === 'all' ? [{ type: 'choice' as const, id: 'star', label: 'Star', options: CIRCLERS.map((c) => ({ value: c.id, label: `${c.id}: once round in ${c.years < 20 ? c.years.toFixed(1) : Math.round(c.years)} years` })), get: () => star.id, set: (v: string) => { star = CIRCLERS.find((c) => c.id === v)!; app.refresh(); } }] : []),
    { type: 'readout', id: 'far', label: `From the middle, ${mine().id} is`, value: () => { const d = away(mine(), year); return `${n(d)} times as far as the Earth is from the Sun${d < 200 ? '. That is only four times as far as Neptune' : ''}`; } },
    { type: 'readout', id: 'speed', label: 'Its speed', value: () => { const v = speed(mine(), year); return `${n(v)} km a second${v > 3000 ? `, or ${((v / 299792) * 100).toFixed(1)}% of the speed of light` : ''}`; } },
    ...(view === 'all' ? [
      { type: 'readout' as const, id: 'weigh', label: 'Weigh the middle with it', value: () => `Take the size of its path and the time for one lap, and ${star.id} says ${(weigh(star) / 1e6).toFixed(1)} million Suns. Try another star. They all agree` },
      { type: 'readout' as const, id: 'see', label: 'Can I see it?', value: () => 'You can find the spot, in Sagittarius. But dust hides the middle from our eyes. These stars were watched in infrared, warm light that gets through. The black hole’s glowing edge was first pictured in 2022, with radio dishes all round the Earth' },
    ] : [
      { type: 'readout' as const, id: 'pass', label: 'May 2018', value: () => 'S2 comes this close every 16 years. In 2018 astronomers saw its light come out of the pull a little redder, just as Einstein’s theory says it must' },
      { type: 'readout' as const, id: 'next', label: 'Next time', value: () => 'In 2034' },
    ]),
    { type: 'readout', id: 'safe', label: 'Are we in danger?', value: () => 'No. It is 27,000 light-years away, and it doesn’t suck things in. It pulls like anything else of its weight, and stars can circle it safely, as we circle the Sun' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'all' ? 'The paths and times are the measured ones, seen as from Earth. Turn them to see their true tilts. Ten stars out of some forty are shown, as dots far too big' : 'To scale, with Neptune’s path round the Sun in green to compare. The star is drawn far too big, and the black hole itself would be smaller than a pixel') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { year += dt * (view === 'near' ? 0.12 : 1.6); if (view === 'near' && year > 2019.2) year = 2017.6; if (year > 2050) year = 1992; }
    app.engine.marks.marks = shown().map((c) => ({ pos: put(spot(c, year)), color: c === mine() ? '#ffe08a' : '#cfe0ff', px: c === mine() ? 34 : 22 }));
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset: number): Label => ({ key, text, dir: sub(p, f.eye), kind: 'place', priority: 110, offset });
    return [tag('he-s', mine().id, put(spot(mine(), year)), -20), tag('he-m', view === 'near' ? 'The black hole' : 'Nothing to see', onStage([0, view === 'near' ? 0.12 : 0, 0]), view === 'near' ? -14 : 22)];
  },
};
