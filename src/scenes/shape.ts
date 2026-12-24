import { beam, corner, gap, place, side, SIDE, type Spot } from '../core/bend';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const EDGE = 1.4, APART = 0.3, LONG = 2.3;
let k = 0;
let beams = false;
const draw = (s: Spot[]) => s.map((p) => onStage(place(k, p)));
const kind = () => (k > 0.02 ? 'Curved like a ball' : k < -0.02 ? 'Curved like a saddle' : 'Flat');

export const shapeOfSpace: SceneDef = {
  id: 'what-shape-is-space', q: null, title: 'What shape is space?', question: 'What shape is space?',
  answer: [
    'As far as anyone can tell, flat. That doesn’t mean thin like paper. It means the rules you learn at school hold: a triangle’s corners add up to 180 degrees, and lines that start side by side stay the same distance apart.',
    'It didn’t have to be so. Matter and energy bend space, and enough of them would have curved all of it, like the surface of a ball. Then a triangle’s corners would add up to more. With too little, it would curve the other way, like a saddle, and they’d add up to less.',
    'People have measured a triangle that reaches across the whole sky. The oldest light has blotches in it, and we know how big they really are, and how far away. How big they look gives the shape of the space in between. It came out flat, to within half a percent.',
  ],
  setup(app) {
    k = 0; beams = false; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); const L = app.engine.lines;
    for (let i = 1; i <= 7; i++) L.set(`sh-r${i}`, { space: 'world', color: '#6f8fd8', width: 1, alpha: 0.4, pts: () => draw(Array.from({ length: 73 }, (_, j): Spot => [(EDGE * i) / 7, (j / 72) * 2 * Math.PI])) });
    for (let i = 0; i < 24; i++) L.set(`sh-s${i}`, { space: 'world', color: '#6f8fd8', width: 1, alpha: 0.3, pts: () => draw(Array.from({ length: 21 }, (_, j): Spot => [(EDGE * j) / 20, (i / 24) * 2 * Math.PI])) });
    for (let i = 0; i < 3; i++) L.set(`sh-t${i}`, { space: 'world', color: '#ffcf6a', width: 3.5, alpha: 1, pts: () => (beams ? [] : draw(side(k, i))) });
    for (const o of [-1, 1]) L.set(`sh-b${o}`, { space: 'world', color: '#8ff0b0', width: 3.5, alpha: 1, pts: () => (beams ? draw(beam(k, o * APART, LONG).filter((p) => p[0] <= EDGE + 0.01)) : []) });
  },
  views: [{ id: 'triangle', label: 'A triangle', go: (a: App, i: boolean) => { beams = false; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0.72, fov: 45 }, i); } }, { id: 'beams', label: 'Two beams of light', go: (a: App, i: boolean) => { beams = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0.72, fov: 45 }, i); } }],
  controls: () => [
    { type: 'slider', id: 'k', label: 'Bend space', min: -1, max: 1, step: 0.02, get: () => k, set: (v) => { k = Math.abs(v) < 0.01 ? 0 : v; }, format: kind },
    { type: 'readout', id: 'sum', label: 'The triangle’s corners add up to', value: () => `${Math.round(corner(k) * 3)}°` },
    { type: 'readout', id: 'gap', label: 'Beams that start side by side', value: () => { const g = gap(k, LONG, 2 * APART) / (2 * APART); return Math.abs(g - 1) < 0.02 ? 'Stay the same distance apart' : g < 0 ? 'Bend together, and cross' : g < 1 ? 'Bend toward each other' : `Spread, to ${g.toFixed(1)} times as far apart`; } },
    { type: 'readout', id: 'ours', label: 'Ours', value: () => 'Flat, as well as we can measure. If it curves at all, it is so gently that we see only a small piece, just as a field looks flat on a round Earth' },
    { type: 'readout', id: 'end', label: 'So does it go on for ever?', value: () => 'Nobody knows. Flat space could have no end. Or it could join up with itself, like a game where you leave on the right and come back on the left. People have looked for repeats in the sky, and found none' },
    { type: 'readout', id: 'near', label: 'But doesn’t the Sun bend space?', value: () => 'Yes, close to it. Every heavy thing makes its own dent. This is about the shape of the whole, with the dents smoothed out' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The angles and the beams are worked out exactly. But these are flat creatures’ worlds, with only two directions. Real space has three, and nobody can picture that bending. The ball is drawn as it is. A true saddle world won’t fit in ordinary space, so that one is a likeness' },
  ],
  labels: (app, f): Label[] => { if (app.engine.travelling || beams) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return [0, 1, 2].map((i) => tag(`sh-${i}`, `${Math.round(corner(k))}°`, place(k, [SIDE * 1.17, (i * 2 * Math.PI) / 3 + Math.PI / 2]))); },
};
