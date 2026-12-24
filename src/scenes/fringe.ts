import { BUBBLE, FAR, KUIPER, NEAR, OORT, PROXIMA, SEDNA, voyagerAt, years, zone } from '../core/fringe';
import { rng } from '../core/galaxy';
import { circle } from '../render/lines';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const R = 1.4, UP: Vec3 = [0, 1, 0], PLANETS = [['Jupiter', 5.2], ['Saturn', 9.54], ['Uranus', 19.2], ['Neptune', 30.07]] as const;
/** Voyager 1's way out, well above the planets, and the way to the nearest star. */
const OUT: Vec3 = [-0.62, 0.57, 0.54], NEXT: Vec3 = [0.83, -0.5, 0.24];
let log = NEAR;
let running = true;
let last = 0;
let belt = new Float32Array(0);
let shell = new Float32Array(0);
let beltOut = new Float32Array(0);
let shellOut = new Float32Array(0);
const k = (au: number) => (R * au) / 10 ** log;
const along = (d: Vec3, au: number): Vec3 => [d[0] * k(au), d[1] * k(au), d[2] * k(au)];
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const seen = (s: number) => s > 0.02 && s < 6;

export const fringe: SceneDef = {
  id: 'where-the-solar-system-ends', q: null, title: 'The solar system’s edge', question: 'Where does the solar system end?',
  answer: [
    'It depends on what you count. The planets end at Neptune. The Sun’s wind ends four times farther out. But the Sun’s pull holds on to things thousands of times farther still, perhaps halfway to the next star.',
    'Those far things are the Oort cloud: lumps of ice in a great shell all round us, not in a flat ring like the planets. Jan Oort worked out in 1950 that it must be there, because new comets keep coming, from every side.',
    'Voyager 1, the farthest thing we have ever sent, left the Sun’s wind in 2012. People often say it has left the solar system. It will need centuries just to reach the Oort cloud, and tens of thousands of years to come out on the other side.',
  ],
  setup(app) {
    log = NEAR; running = true; const r = rng(1950); belt = new Float32Array(1800 * 3); shell = new Float32Array(6000 * 3);
    for (let i = 0; i < 1800; i++) { const a = r() * 6.2832, d = KUIPER[0] + 9 + (KUIPER[1] - KUIPER[0] - 9) * r() * (r() < 0.9 ? 1 : 1.8); belt.set([d * Math.cos(a), d * (r() - 0.5) * 0.22, d * Math.sin(a)], i * 3); }
    for (let i = 0; i < 6000; i++) { const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z), d = OORT[0] * (OORT[1] / OORT[0]) ** Math.sqrt(r()); shell.set([d * q * Math.cos(a), d * z, d * q * Math.sin(a)], i * 3); }
    beltOut = new Float32Array(belt.length); shellOut = new Float32Array(shell.length); app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 }); const L = app.engine.lines;
    for (const [name, au] of PLANETS) L.set(`fr-${name}`, { space: 'world', color: '#8fb8ff', width: 1.5, alpha: 0.7, pts: () => (seen(k(au)) ? circle([0, 0, 0], UP, k(au)).map(onStage) : []) });
    // The bubble is blunt at the front, where the Sun meets the gas between the stars, and drawn out behind.
    for (const turn of [0, 1, 2]) L.set(`fr-b${turn}`, { space: 'world', color: '#ffcf6a', width: 1.5, alpha: 0.55, pts: () => { const s = k(BUBBLE); return seen(s) ? Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), w = s * (x < 0 ? 1 : 1 + 0.7 * x * x), t = (turn * Math.PI) / 3; return onStage([x * w, y * s * Math.cos(t), y * s * Math.sin(t)]); }) : []; } });
    L.set('fr-s', { space: 'world', color: '#ff8a6a', width: 1.5, alpha: 0.75, pts: () => { const a = SEDNA.near / (1 - SEDNA.e); return seen(k(a)) ? Array.from({ length: 121 }, (_, i) => { const t = (i / 120) * 2 * Math.PI, d = (a * (1 - SEDNA.e ** 2)) / (1 + SEDNA.e * Math.cos(t)); return onStage([k(d) * Math.cos(t + 2.4), k(d) * 0.2 * Math.sin(t), k(d) * Math.sin(t + 2.4)]); }) : []; } });
    L.set('fr-v', { space: 'world', color: '#8ff0b0', width: 1.5, alpha: 0.7, pts: () => { const d = voyagerAt(app.today); return seen(k(d)) ? [onStage([0, 0, 0]), onStage(along(OUT, d))] : []; } });
  },
  views: [{ id: 'out', label: 'Step outward', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0.5, fov: 45 }, i) }],
  controls: (app) => [
    { type: 'slider', id: 'log', label: 'We can see out to', min: NEAR, max: FAR, step: 0.01, get: () => log, set: (v) => { log = v; running = false; }, format: () => { const d = 10 ** log; return d > 30000 ? `${(d / 63241).toFixed(1)} light-years` : `${n(d)} times the Earth’s distance`; } },
    { type: 'toggle', id: 'run', label: 'Keep going outward', get: () => running, set: (v) => { running = v; if (v && log >= FAR) log = NEAR; } },
    { type: 'readout', id: 'zone', label: 'Here you find', value: () => zone(10 ** log).name },
    { type: 'readout', id: 'note', label: 'About it', value: () => zone(10 ** log).note },
    { type: 'readout', id: 'trip', label: 'Voyager 1 gets this far', value: () => { const y = years(10 ** log, app.today); return y < 0 ? 'Already past it' : y < 1000 ? `In about ${n(y)} years` : `In about ${n(y)} years, if it were heading straight out`; } },
    { type: 'readout', id: 'far', label: 'Voyager 1 today', value: () => `About ${Math.round(voyagerAt(app.today))} times as far from the Sun as the Earth is. In November 2026 it passed one light-day: its radio takes a whole day to reach us` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Distances are to scale at every step, but the icy lumps are only scattered by chance, and there are far more of them. The shape of the Sun’s bubble is still argued over. Nobody has seen the Oort cloud, and its edges could be off by half or more' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { log = Math.min(FAR, log + dt * 0.24); if (log >= FAR) running = false; }
    const s = k(1), b = k(KUIPER[1]), o = k(OORT[1]); for (let i = 0; i < belt.length; i++) beltOut[i] = belt[i]! * s; for (let i = 0; i < shell.length; i++) shellOut[i] = shell[i]! * s;
    app.engine.motes.sets = [...(b > 0.05 && b < 9 ? [{ at: beltOut, color: '#a9d4ff', px: 4, alpha: 0.7 * Math.min(1, b) }] : []), ...(o > 0.05 && k(OORT[0]) < 3 ? [{ at: shellOut, color: '#a9d4ff', px: 3.6, alpha: 0.55 * Math.min(1, 2.2 / Math.max(1, k(OORT[0]) * 4)) }] : [])];
    const v = voyagerAt(app.today); app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#ffe08a', px: 30 }, ...(k(v) > 0.12 && k(v) < 4 ? [{ pos: onStage(along(OUT, v)), color: '#8ff0b0', px: 18 }] : []), ...(k(PROXIMA) < 2.4 ? [{ pos: onStage(along(NEXT, PROXIMA)), color: '#ff9a6a', px: 26 }] : [])];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return []; const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }); const v = voyagerAt(app.today), on = (au: number, lo = 0.3, hi = 1.9) => k(au) > lo && k(au) < hi, out: Label[] = [tag('fr-0', 'The Sun', [0, 0, 0], 20)];
    for (const [name, au] of PLANETS) if (on(au, 0.4)) out.push(tag(`fr-${name}`, name, [k(au) * 0.7, 0, k(au) * 0.7], 8));
    if (on(KUIPER[1], 0.5)) out.push(tag('fr-k', 'Kuiper belt', [-k(44) * 0.7, 0, k(44) * 0.7], 10)); if (on(BUBBLE)) out.push(tag('fr-b', 'Where the Sun’s wind ends', [0, k(BUBBLE), 0], -12));
    if (on(v)) out.push(tag('fr-v', 'Voyager 1', along(OUT, v), 16)); if (on(480, 0.35)) out.push(tag('fr-s', 'Sedna’s path', [k(700) * 0.68, 0, -k(700) * 0.6])); if (on(OORT[1], 0.45, 4)) out.push(tag('fr-o', 'Oort cloud', [0, -Math.min(1.5, k(OORT[1]) * 0.9), 0], 12)); if (on(PROXIMA, 0.4)) out.push(tag('fr-p', 'The nearest star', along(NEXT, PROXIMA), 18)); return out;
  },
};
