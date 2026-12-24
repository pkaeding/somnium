import { rng } from '../core/galaxy';
import { EARTH_T, effect, field, fieldLine, FRIDGE_T, STAR_KM } from '../core/magnet';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const R = 0.42, FAR = 400000;
let km = 192000;
let last = 0;
let time = 0;
/** Seconds since the last quake; the star starts out quiet. */
let quake = 99;
let shell = new Float32Array(0);
let gas = new Float32Array(0);
/** Every tenfold step of distance is the same length on screen. */
const place = (d: number): number => R * (1 + (3.3 * Math.log10(d / STAR_KM)) / Math.log10(FAR / STAR_KM));
const n = (v: number, d = 2): string => { for (const [m, s] of [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']] as const) if (v >= m) return `${Number((v / m).toPrecision(d))}${s}`; return Number(v.toPrecision(d)).toLocaleString('en-US'); };
const LINES = [2.2, 3.4, 5.4].flatMap((reach, a) => Array.from({ length: 8 }, (_, i) => ({ reach, turn: (i + a / 3) * (Math.PI / 4) })));

export const magnet: SceneDef = {
  id: 'strongest-magnet', q: null, title: 'The strongest magnets', question: 'What is the strongest magnet of all?',
  answer: [
    'A magnetar: a dead star no wider than a city, with a magnetic field about a million million times that of a fridge magnet. If one passed halfway between us and the Moon, it could wipe every bank card on Earth.',
    'It is a kind of neutron star, the crushed heart of a star that exploded. A few are born spinning so fast that their churning winds the field up to a monstrous strength. After some ten thousand years it has mostly died away.',
    'The field is so strong that it can crack the star’s crust. When that happened to one on the far side of our galaxy, its flash reached us on 27 December 2004. It disturbed the top of our air, from tens of thousands of light-years away.',
  ],
  setup(app) {
    km = 192000; quake = 99; time = 0; const r = rng(2004); shell = new Float32Array(2600 * 3); gas = new Float32Array(2600 * 3);
    for (let i = 0; i < 2600; i++) { const z = r() * 2 - 1, a = r() * 2 * Math.PI, q = Math.sqrt(1 - z * z), s = 0.6 + 0.4 * r(); shell.set([s * q * Math.cos(a), s * z, s * q * Math.sin(a)], i * 3); }
    app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    LINES.forEach((l, i) => app.engine.lines.set(`mg-${i}`, { space: 'world', color: ['#a9c4ff', '#7f9cf0', '#5a6fd0'][Math.floor(i / 8)]!, width: 1.6, alpha: 0.6, pts: () => { const shake = quake < 4 ? Math.sin(time * 31 + i) * 0.09 * (1 - quake / 4) : 0; return fieldLine(l.reach * (1 + shake), l.turn + time * 0.5, 0.5 + shake * 4).map((p) => onStage([p[0] * R, p[1] * R, p[2] * R])); } }));
  },
  views: [{ id: 'star', label: 'Meet a magnetar', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.22, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'slider', id: 'km', label: 'You are', min: Math.log10(STAR_KM), max: Math.log10(FAR), step: 0.005, get: () => Math.log10(km), set: (v) => { km = 10 ** v; }, format: () => `${n(km, 3)} km from its middle` },
    { type: 'readout', id: 'effect', label: 'There', value: () => effect(km) },
    { type: 'readout', id: 'field', label: 'The field is', value: () => { const t = field(km); return t > FRIDGE_T ? `${n(t / FRIDGE_T)} times a fridge magnet` : `${n(t / EARTH_T)} times the Earth’s own`; } },
    { type: 'buttons', id: 'do', label: '', actions: [{ id: 'quake', label: 'Crack the crust', run: () => { quake = 0; app.refresh(); } }] },
    { type: 'readout', id: 'flash', label: 'That starquake of 2004', value: () => 'In a tenth of a second it gave out more energy than the Sun does in 150,000 years' },
    { type: 'readout', id: 'near', label: 'Is there one near us?', value: () => 'No. The nearest known are thousands of light-years away, and only about thirty have been found' },
    { type: 'readout', id: 'pulsar', label: 'Isn’t that a pulsar?', value: () => 'They are cousins. A pulsar lives on its spin, and a magnetar on its magnetism. Magnetars turn slowly, about once in two to twelve seconds' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The field strengths are worked out for a plain two-ended magnet. Distances are squashed on screen: each step out is ten times farther. Really its pull, its heat and its X-rays would kill you too, and from farther away. Magnetism can’t be seen, so the lines are only a drawing' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; time += dt; quake += dt; const on = quake < 4, w = quake / 4, flash = on ? Math.exp(-quake * 1.5) : 0;
    app.engine.stage.balls = [{ id: 'sun', pos: [0, 0, 0], r: R, spin: { pole: [0, 1, 0], prime: [Math.cos(time * 0.5), 0, -Math.sin(time * 0.5)] }, sun: [9, 9, 9], tint: [0.6 + flash, 0.75 + flash, 1 + flash] }];
    if (on) { const s = R + 3.4 * w; for (let i = 0; i < gas.length; i++) gas[i] = shell[i]! * s; }
    app.engine.motes.sets = on ? [{ at: gas, color: '#d8e4ff', px: 8, alpha: 0.6 * (1 - w) ** 1.5 }] : [];
    app.engine.marks.marks = app.engine.travelling ? [] : [{ pos: onStage([place(km) * 0.94, place(km) * 0.34, 0]), color: '#ffe08a', px: 24 }, ...(flash > 0.02 ? [{ pos: onStage([0, 0, 0]), color: '#e8f0ff', px: 90 + 420 * flash, alpha: Math.min(1, flash * 1.4) }] : [])];
  },
  labels: (app, f): Label[] => { if (app.engine.travelling) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); return [tag('mg-y', 'You', [place(km) * 0.94, place(km) * 0.34, 0], 18), tag('mg-s', 'Magnetar', [0, -R, 0], 18)]; },
};
