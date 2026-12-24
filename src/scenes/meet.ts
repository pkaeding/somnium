import { apart, DAY, gap, MEETINGS, meetings, seen } from '../core/meet';
import { position } from '../core/ephemeris';
import { raDecToWorld } from '../core/frames';
import { kmToAu } from '../core/units';
import { add, addScaled, cross, norm, scale, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const K = 1.55 / 9.6, SPAN = 220;
let view = 'sky';
let pick: (typeof MEETINGS)[number] = MEETINGS[0];
let list = meetings(pick.ms, SPAN);
let off = -60;
let running = true;
let last = 0;
let paths: { jupiter: Vec3[]; saturn: Vec3[] } = { jupiter: [], saturn: [] };
const best = () => list.reduce((a, b) => (b.apart < a.apart ? b : a));
/** Three meetings are watched from the middle of the year; one, from the day itself. */
const zero = () => (list.length > 1 ? pick.ms : best().ms);
const ms = () => zero() + off * DAY;
const reach = () => (list.length > 1 ? 150 : 60);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const choose = () => { list = meetings(pick.ms, SPAN); off = -reach(); paths = { jupiter: [], saturn: [] }; for (let d = -reach(); d <= reach(); d += 3) { paths.jupiter.push(seen('jupiter', zero() + d * DAY)); paths.saturn.push(seen('saturn', zero() + d * DAY)); } };
const aim = (): Vec3 => norm(add(seen('jupiter', zero()), seen('saturn', zero())));
const look = (a: App, i: boolean) => a.go(skyView(a.today, aim(), raDecToWorld(0, 90), list.length > 1 ? 34 : 20), i);
const date = () => { const d = new Date(ms()), y = d.getUTCFullYear(), m = d.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }); return y > 0 ? `${d.getUTCDate()} ${m} ${y}` : `${m}, ${1 - y} BC`; };
const at = (id: 'earth' | 'jupiter' | 'saturn'): Vec3 => scale(position(id, ms()), K);
/** A Moon-sized ring, a little below the meeting. */
const moonAt = (): Vec3 => norm(addScaled(aim(), raDecToWorld(0, 90), list.length > 1 ? -0.13 : -0.08));

export const meet: SceneDef = {
  id: 'when-planets-meet', q: null, title: 'When planets meet', question: 'What was the Star of Bethlehem?',
  answer: [
    'Nobody knows. It may have been a comet, an exploding star, or a story and not a star at all. But one old idea is that it was two planets, meeting in the sky.',
    'Jupiter and Saturn pass one another about every twenty years. It is called a great conjunction. In 7 BC they did it three times in one year. Johannes Kepler worked that out in 1614, and thought it had something to do with the star. He is also the author of the Somnium, the dream that this site is named after.',
    'Such meetings are only a matter of lining up. The two are never really close.',
  ],
  perView: true,
  setup(app) {
    view = 'sky'; pick = MEETINGS[0]; running = true; choose();
    app.rate(0);
    const L = app.engine.lines;
    for (const [id, color] of [['jupiter', '#ffd9a0'], ['saturn', '#e8e0a0']] as const) {
      L.set(`me-${id}`, { space: 'sky', color, width: 1.6, alpha: 0.6, pts: () => (view === 'sky' ? paths[id] : []) });
      L.set(`me-o${id}`, { space: 'world', color, width: 1.3, alpha: 0.5, pts: () => (view === 'space' ? circle([0, 0, 0], [0, 1, 0], (id === 'jupiter' ? 5.2 : 9.55) * K).map(onStage) : []) });
    }
    L.set('me-moon', { space: 'sky', color: '#ece6d8', width: 1.8, alpha: 0.9, pts: () => { if (view !== 'sky') return []; const c = moonAt(), x = norm(cross(c, [0, 1, 0])), y = cross(x, c), r = (0.26 * Math.PI) / 180; return Array.from({ length: 41 }, (_, i) => norm(addScaled(addScaled(c, x, r * Math.cos((i * Math.PI) / 20)), y, r * Math.sin((i * Math.PI) / 20)))); } });
    L.set('me-oe', { space: 'world', color: '#8fb8ff', width: 1.3, alpha: 0.6, pts: () => (view === 'space' ? circle([0, 0, 0], [0, 1, 0], K).map(onStage) : []) });
    for (const id of ['jupiter', 'saturn'] as const) L.set(`me-s${id}`, { space: 'world', color: '#f0c15a', width: 1.8, alpha: 0.9, dashes: 60, pts: () => (view === 'space' ? [onStage(at('earth')), onStage(addScaled(at('earth'), seen(id, ms()), 1.95))] : []) });
  },
  views: [
    { id: 'sky', label: 'In our sky', go: (a, i) => { view = 'sky'; a.engine.stage.balls = []; a.options({ orbits: false, only: ['sun'], ground: false, atmosphere: false, constellations: true, constellationNames: true, bodyNames: false, starNames: false, deepSky: false, limitMag: 6 }); look(a, i); } },
    { id: 'space', label: 'Where they really are', go: (a, i) => { view = 'space'; a.options({ orbits: false, only: [], ground: false, constellations: false, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 1.1, fov: 45 }, i); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'pick', label: 'Meeting', options: MEETINGS.map((m) => ({ value: m.id, label: m.label })), get: () => pick.id, set: (v) => { pick = MEETINGS.find((m) => m.id === v)!; choose(); if (view === 'sky') look(app, false); app.refresh(); } },
    { type: 'slider', id: 'off', label: 'Date', min: -150, max: 150, step: 0.5, get: () => off, set: (v) => { off = Math.max(-reach(), Math.min(reach(), v)); running = false; }, format: () => date() },
    { type: 'toggle', id: 'run', label: 'Let the days pass', get: () => running, set: (v) => { running = v; if (v && off >= reach()) off = -reach(); } },
    { type: 'readout', id: 'apart', label: 'They look', value: () => { const a = apart(ms()); return `${a < 1 ? a.toFixed(2) : a.toFixed(1)}° apart: ${a < 0.45 ? `a ${['', 'whole', 'half', 'third', 'quarter', 'fifth'][Math.min(5, Math.round(0.52 / a))]} of the Moon’s width` : `${n(a / 0.52)} Moons side by side`}`; } },
    { type: 'readout', id: 'gap', label: 'They really are', value: () => `${n(gap(ms()) * 149.6)} million km apart. Saturn is nearly twice as far away as Jupiter` },
    { type: 'readout', id: 'how', label: 'How often?', value: () => (pick.id === 'bc' ? `Three times that year, never closer than ${best().apart.toFixed(1)}°. The Earth overtook them both as they met, so they went by, back, and by again. That last happened in 1980 and 1981` : 'About every 20 years. Jupiter goes round in 12 years and Saturn in 29, so Jupiter keeps catching up') },
    { type: 'readout', id: 'close', label: 'The closest one', value: () => (pick.id === '1623' ? 'It was even closer than in 2020, but it was so near the Sun in the sky that probably hardly anyone saw it' : 'On 21 December 2020 both fitted in one small telescope view, moons, rings and all. It was the closest since 1623') },
    { type: 'readout', id: 'star', label: 'Was it the star, then?', value: () => 'Probably not. In 7 BC the two were always about two Moon widths apart, so nobody would have taken them for one star. A Babylonian almanac of that year mentions the planets, but makes no fuss about it' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'sky' ? 'The planets’ paths are the real ones, worked out for each date. The planets are drawn as dots, far brighter and wider than life. The ring is the real size of the Moon' : 'Directions and distances are to scale; the Sun and planets are not. The two gold lines are your two lines of sight') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { off += dt * (list.length > 1 ? 16 : 7); if (off >= reach()) { off = reach(); running = false; } }
    if (view === 'sky') { app.engine.marks.marks = app.engine.travelling ? [] : [{ pos: addScaled(f.eye, seen('jupiter', ms()), 10), color: '#ffd9a0', px: 34 }, { pos: addScaled(f.eye, seen('saturn', ms()), 10), color: '#e8e0a0', px: 24 }]; return; }
    app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#fff2c0', px: 40 }, { pos: onStage(at('earth')), color: '#8fb8ff', px: 22 }, { pos: onStage(at('jupiter')), color: '#ffd9a0', px: 36 }, { pos: onStage(at('saturn')), color: '#e8e0a0', px: 30 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const j = seen('jupiter', ms()), s = seen('saturn', ms()), tag = (key: string, text: string, dir: Vec3, offset: number): Label => ({ key, text, dir, kind: 'place', priority: 110, offset });
    if (view === 'sky') return [tag('me-j', 'Jupiter', j, -20), tag('me-s', 'Saturn', s, 20), tag('me-m', 'The Moon’s size', moonAt(), 24)];
    return (['earth', 'jupiter', 'saturn'] as const).map((id) => tag(`me-${id}`, id[0]!.toUpperCase() + id.slice(1), sub(onStage(at(id)), f.eye), 20));
  },
};
