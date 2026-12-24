import { FAMILIES, inside, leaves, NOW, sunLight, zone, type Family } from '../core/wet';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const BANDS = 26;
let view = 'sun';
let age = NOW;
let star: Family = FAMILIES[1]!;
let running = false;
let last = 0;
let time = 0;
const fam = () => (view === 'sun' ? FAMILIES[0]! : star);
const light = () => (view === 'sun' ? sunLight(age) : star.light);
/** Stage units for one AU: the picture always fits. */
const K = () => (view === 'sun' ? 0.78 : 1.45 / zone(star.light)[1]);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const spot = (au: number, i: number): Vec3 => { const a = i * 2.1 + (time * 0.25) / (au * K()) ** 1.5; return [au * K() * Math.cos(a), 0, -au * K() * Math.sin(a)]; };
const when = () => { const d = age - NOW; return Math.abs(d) < 0.03 ? 'Today' : `${n(Math.abs(d) * 1000)} million years ${d < 0 ? 'ago' : 'from now'}`; };

export const wet: SceneDef = {
  id: 'where-water-stays-wet', q: null, title: 'Where water stays wet', question: 'How far from a star could we live?',
  answer: [
    'Every living thing we know of needs liquid water. Too near a star and seas boil away. Too far and they freeze. In between is a belt where a planet with the right air could keep its seas. It is called the habitable zone, or the Goldilocks zone: not too hot, not too cold.',
    'A brighter star has its belt farther out. A dim red one keeps it so close that a year there lasts only days.',
    'And the belt moves. The Sun is slowly growing brighter. In about a billion years the belt will have passed us by, and the Earth’s seas will go.',
  ],
  perView: true,
  setup(app) {
    view = 'sun'; age = NOW; star = FAMILIES[1]!; running = false; time = 0;
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines;
    for (let i = 0; i <= BANDS; i++) L.set(`wt-b${i}`, { space: 'world', color: '#5fd08a', width: i % BANDS === 0 ? 2.4 : 3, alpha: i % BANDS === 0 ? 0.95 : 0.2, pts: () => { const [a, b] = zone(light()); return circle([0, 0, 0], [0, 1, 0], (a + ((b - a) * i) / BANDS) * K()).map(onStage); } });
    for (let i = 0; i < 7; i++) L.set(`wt-p${i}`, { space: 'world', color: '#ece6d8', width: 1.1, alpha: 0.5, pts: () => { const p = fam().planets[i]; return p ? circle([0, 0, 0], [0, 1, 0], p[1] * K()).map(onStage) : []; } });
  },
  views: ([['sun', 'Round our Sun'], ['others', 'Round other stars']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => { view = id; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The star', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.6, yaw: -Math.PI / 2, pitch: 0.95, fov: 45 }, i); } })),
  controls: () => (view === 'sun' ? [
    { type: 'slider', id: 'age', label: 'When', min: 0.1, max: 8, step: 0.01, get: () => age, set: (v) => { age = v; running = false; }, format: () => when() },
    { type: 'toggle', id: 'run', label: 'Let the ages pass', get: () => running, set: (v) => { running = v; if (v && age > 7.9) age = 0.1; } },
    { type: 'readout', id: 'light', label: 'The Sun is', value: () => { const p = Math.round((sunLight(age) - 1) * 100); return p === 0 ? 'As bright as now' : `${Math.abs(p)}% ${p < 0 ? 'fainter' : 'brighter'} than now`; } },
    { type: 'readout', id: 'in', label: 'In the belt', value: () => FAMILIES[0]!.planets.filter((p) => inside(p[1], light())).map((p) => p[0]).join(' and ') || 'Nobody' },
    { type: 'readout', id: 'left', label: 'How long has Earth got?', value: () => `By these edges, about ${n((leaves(1) - NOW) * 1000)} million years. The Sun itself will last five times as long as that` },
    { type: 'readout', id: 'mars', label: 'Then why is Mars dry?', value: () => 'The belt only says what is possible. Mars is small. It lost most of its air, and without air to press on it, water can’t stay liquid' },
    { type: 'readout', id: 'faint', label: 'A puzzle', value: () => 'When the Earth was young the Sun was a quarter fainter, yet there were seas. Our early air must have held more heat than now' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Distances are to scale, sizes are not. Studies put the edges in different places: the inner one anywhere from about 0.8 to 1 times our distance, the outer one from 1.4 to 2.4. Drawn here: 0.95 and 1.67' },
  ] : [
    { type: 'choice', id: 'star', label: 'Star', options: FAMILIES.slice(1).map((s) => ({ value: s.id, label: s.name })), get: () => star.id, set: (v) => { star = FAMILIES.find((s) => s.id === v)!; } },
    { type: 'readout', id: 'belt', label: 'Its belt', value: () => { const [a, b] = zone(star.light); return `From ${n(a)} to ${n(b)} times Earth’s distance from the Sun`; } },
    { type: 'readout', id: 'who', label: 'Who is in it?', value: () => (star.id === 'trappist' ? `Planets ${star.planets.filter((p) => inside(p[1], star.light)).map((p) => p[0]).join(', ')} of its seven, by these edges. All of them would fit inside Mercury’s path several times over` : 'No planets are known there. It has a dead companion star, which blew up into a giant long ago and would have roasted any') },
    { type: 'readout', id: 'risk', label: 'Would it be nice there?', value: () => (star.id === 'trappist' ? 'Perhaps not. So close in, one side probably always faces the star. Red dwarfs also throw out fierce flares, which may strip a planet’s air away. The Webb telescope is looking' : 'Not for long. A star this bright burns out in about a billion years. On Earth, life took most of that time to get past slime') },
    { type: 'readout', id: 'other', label: 'Is the belt the only place?', value: () => 'No. Europa and Enceladus are far outside ours, and have seas under their ice, warmed by the pull of their planets' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The belt is moved only for how bright the star is. Its colour matters a little too: red light warms a planet better, so a red dwarf’s belt really lies slightly farther out' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (!app.engine.travelling) time += dt;
    if (view === 'sun' && running && !app.engine.travelling) { age += dt * 0.5; if (age >= 8) { age = 8; running = false; } }
    app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: fam().color, px: 70 + 22 * Math.max(-1, Math.log10(light())) }, ...fam().planets.map(([, au], i) => ({ pos: onStage(spot(au, i)), color: inside(au, light()) ? '#8ff0b0' : au < zone(light())[0] ? '#ff8a5a' : '#9cc4ff', px: 20 }))];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 14): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    const [a, b] = zone(light()); return [...fam().planets.map(([name, au], i) => tag(`wt-${i}`, name, spot(au, i))), tag('wt-z', 'Water could be liquid', [0, 0, ((a + b) / 2) * K()], 0)];
  },
};
