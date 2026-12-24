import { CRACKS, DEEPEST, EARTH_SEA, FOUND, likeOnEarth, MOONS, pass, PASS, pressure, seaVolume, spray, whereAt, type IceMoon } from '../core/oceans';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

const SPAN = 60;
let view = 'europa';
let depth = 0;
let secs = -45;
let playing = true;
let last = 0;
let drawn = '';
const moon = (): IceMoon => (view === 'europa' ? MOONS.europa : MOONS.enceladus);
const km = (x: number, y: number, z: number): Vec3 => onStage([x / STAGE_KM, y / STAGE_KM, z / STAGE_KM]);
const craft = (): Vec3 => km(pass(secs).along, MOONS.enceladus.radiusKm + PASS.low, 0);
const n = (v: number) => Number(v.toPrecision(2)).toLocaleString('en-US');
/** Saturn, as big as it looks from there. */
const [SAT_KM, SAT_TURN] = [238000, -0.06];
const saturn: Vec3 = [Math.cos(SAT_TURN) * SAT_KM, 0, Math.sin(SAT_TURN) * SAT_KM];

function watch(app: App, instant: boolean): void {
  const e = app.engine, tall = e.width < e.height ? 1.45 : 1, o = e.oceans;
  o.moon = moon(); o.cut = view !== 'plume'; o.spray = view !== 'europa';
  o.sun = view === 'plume' ? [0.75, 0.42, -0.5] : [0.75, 0.45, 0.45];
  e.stage.balls = view === 'plume' ? [{ id: 'saturn', pos: [saturn[0] / STAGE_KM, 0, saturn[2] / STAGE_KM], r: 58232 / STAGE_KM, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [3e5, 8e4, -2.6e5], ambient: 0.05 }] : [];
  if (view === 'plume') app.go({ mode: 'orbit', target: { kind: 'point', name: 'Cassini', pos: craft(), min: kmToAu(20) }, dist: kmToAu(150) * tall, yaw: Math.PI + 0.16, pitch: 0.17, fov: 58 }, instant);
  else { const m = moon(); app.go({ mode: 'orbit', target: { kind: 'point', name: m.name, pos: STAGE_AT, min: kmToAu(m.radiusKm) * 1.15 }, dist: kmToAu(m.radiusKm) * (view === 'europa' ? 5.4 : 5.8) * tall, yaw: 0.2, pitch: 0.3, fov: 45 }, instant); }
}
function chart(app: App): void {
  if (view === 'plume') {
    app.chart({ title: 'Spray around Cassini', alt: `Four bumps as the craft crosses the four cracks, highest near the closest point. Now ${Math.abs(secs).toFixed(0)} seconds ${secs < 0 ? 'before' : 'after'} it`, height: 130, lift: true, draw: (c) => drawRecord(c, {
      from: -SPAN, to: SPAN, cursor: secs, ticks: [-40, 0, 40], tick: (t) => (t ? `${Math.abs(t)} s ${t < 0 ? 'before' : 'after'}` : 'closest'), rows: [{ name: 'Thickness', color: '#8fc7ff', value: spray, say: (v) => (v > 0.25 ? 'thick' : v > 0.05 ? 'thin' : 'almost none'), range: [0, 1.1] }] }) });
    return;
  }
  const m = moon();
  app.chart({ title: `The way down into ${m.name}`, alt: `A slice through ${m.iceHere} km of ice and the sea below it, to a rocky floor ${m.floor} km down. The probe is ${depth.toFixed(0)} km down`, height: 250, lift: true, draw: (c) => {
    const got = fitCanvas(c); if (!got) return;
    const { g, w, h } = got, sky = 22, Y = (d: number) => sky + (d / (m.floor * 1.12)) * (h - sky), box = (a: number, b: number, fill: string | CanvasGradient) => { g.fillStyle = fill; g.fillRect(0, a, w, b - a); };
    box(0, sky, '#05070c'); box(sky, Y(m.iceHere), '#bfdcec');
    const sea = g.createLinearGradient(0, Y(m.iceHere), 0, Y(m.floor)); sea.addColorStop(0, '#2b7bb0'); sea.addColorStop(1, '#0a2342'); box(Y(m.iceHere), Y(m.floor), sea); box(Y(m.floor), h, '#4a3527');
    if (view === 'enceladus') { g.strokeStyle = '#2b7bb0'; g.lineWidth = 3; for (const x of [0.14, 0.3]) { g.beginPath(); g.moveTo(w * x, Y(m.iceHere)); g.lineTo(w * x + 3, sky); g.stroke(); } }
    // Our deepest trench, to the same scale.
    const [tx, deep] = [w * 0.93, DEEPEST / 1000];
    g.fillStyle = 'rgba(240,193,90,0.95)'; g.fillRect(tx, sky, 3, Y(deep) - sky);
    const words = (t: string, x: number, y: number, fill: string, align: CanvasTextAlign = 'left') => { g.fillStyle = fill; g.textAlign = align; g.fillText(t, x, y); };
    const low = h < 120; // a phone held sideways
    if (!low) words('Our deepest trench', tx - 7, Y(deep) + (Y(deep) < Y(m.iceHere) ? 0 : 10), Y(deep) + 6 < Y(m.iceHere) ? '#4b3300' : '#f7dc9c', 'right');
    if (Y(m.iceHere) - sky > 22) words(`Ice, ${m.iceHere} km`, 10, (sky + Y(m.iceHere)) / 2, '#173246');
    else words(`Ice, ${m.iceHere} km here`, 10, 11, '#cfe6f2');
    words(`Sea, about ${m.floor - m.iceHere} km deep`, 10, (Y(m.iceHere) + Y(m.floor)) / 2, '#e4f1fb'); if (!low) words('Rock', 10, (Y(m.floor) + h) / 2, '#f0dccb');
    const y = Y(depth); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(w * 0.55, y - 1, 10, 5, 0, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke();
  } });
}

export const oceans: SceneDef = {
  id: 'ocean-moons', q: null, title: 'Oceans under the ice', question: 'What is under the ice of Europa and Enceladus?',
  answer: [
    'Salt water, and a lot of it. Europa circles Jupiter, Enceladus circles Saturn, and both are frozen hard on the outside. Yet each has a sea all the way round beneath the ice. Europa’s holds perhaps twice as much water as all of ours.',
    'The Sun is too far away to melt them. Their planets do it. Each moon’s path is slightly oval, so the pull keeps changing, and the moon is squeezed and let go on every lap. The kneading makes heat. This is tidal heating.',
    'Enceladus leaks. Near its south pole, four long cracks spray the sea into space. The spacecraft Cassini flew straight through, and tasted it.',
    'It found water, salt, carbon, a source of energy, and signs of hot springs on the sea floor. That is much of what life needs. Nobody knows whether anything lives there.',
    'The next visitors are on their way. Europa Clipper left in 2024, and is due to reach Jupiter in 2030.',
  ],
  perView: true,
  setup(app) {
    depth = 0; secs = -45; playing = true; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], deepSky: false, limitMag: 5 });
    const L = app.engine.lines;
    L.set('oc-path', { space: 'world', color: '#f0c15a', width: 1.5, alpha: 0.6, dashes: 60, pts: () => (view === 'plume' ? [-1, 1].map((s) => km(s * SPAN * PASS.speed, MOONS.enceladus.radiusKm + PASS.low, 0)) : []) });
    // Seen from this moon the rings are edge on: a line.
    L.set('oc-rings', { space: 'world', color: '#e8d8b0', width: 1.6, alpha: 0.8, pts: () => { if (view !== 'plume') return []; const [x, z] = [-Math.sin(SAT_TURN), Math.cos(SAT_TURN)]; return [-140000, 140000].map((r) => km(saturn[0] + x * r, 0, saturn[2] + z * r)); } });
    L.set('oc-dive', { space: 'world', color: '#f0c15a', width: 2.5, alpha: 1, pts: () => (view === 'plume' ? [] : [km(0, moon().radiusKm * 1.12, 0), km(0, moon().radiusKm - depth, 0)]) });
  },
  views: ([['europa', 'Inside Europa'], ['enceladus', 'Inside Enceladus'], ['plume', 'Fly through the spray']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => { view = id; drawn = ''; depth = 0; secs = -45; watch(a, i); } })),
  controls: () => {
    if (view === 'plume') return [
      { type: 'slider', id: 'secs', label: 'Cassini, 28 October 2015', min: -SPAN, max: SPAN, step: 0.5, get: () => secs, set: (v) => { secs = v; playing = false; }, format: (v) => (Math.abs(v) < 0.5 ? 'closest' : `${Math.abs(v).toFixed(0)} s ${v < 0 ? 'before' : 'after'}`) },
      { type: 'toggle', id: 'run', label: 'Keep it flying', get: () => playing, set: (v) => { playing = v; } },
      { type: 'readout', id: 'high', label: 'Above the ice', value: () => `${pass(secs).height.toFixed(0)} km, at ${PASS.speed} km a second. ${Math.abs(pass(secs).along) < Math.abs(CRACKS[0]) + 12 ? 'In the thick of it' : 'Out of the thick of it'}` },
      ...FOUND.map((f, i) => ({ type: 'readout' as const, id: `found-${i}`, label: f.name, value: () => f.why })),
      { type: 'readout', id: 'life', label: 'So is there life?', value: () => 'Nobody knows. Cassini was not built to look for it. It ended its trip in 2017 by diving into Saturn, so that it could never crash here and bring germs from Earth' },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The size, speed and height are true, and so is the width of Saturn. The cracks are simplified, the spray is drawn thicker and slower than it is, and Saturn is placed to be in the picture. South is up. These finds come from many passes over 13 years, and from the ring the spray feeds' },
    ];
    const m = moon();
    return [
      { type: 'slider', id: 'depth', label: 'Send a probe down', min: 0, max: m.floor, step: 0.5, get: () => depth, set: (v) => { depth = v; }, format: (v) => (v ? `${v < 20 ? v.toFixed(1) : v.toFixed(0)} km` : 'on the ice') },
      { type: 'readout', id: 'where', label: 'Where it is', value: () => ({
        surface: view === 'europa' ? 'On the ice, at about −170 °C. No air, and enough radiation from Jupiter to kill a person within days' : 'On clean, bright ice, at about −200 °C. Beside the cracks it is over a hundred degrees warmer',
        ice: 'In the ice. As hard as rock at the top, softer and warmer farther down',
        sea: 'In the sea. Salty, black dark, and close to freezing',
        floor: view === 'europa' ? 'On the sea floor. There may be hot springs here, as on ours. No one has been able to check' : 'On the sea floor. Grains in the spray say there are hot springs here',
      })[whereAt(m, depth)] },
      { type: 'readout', id: 'press', label: 'The weight above', value: () => {
        const b = pressure(m, depth), l = likeOnEarth(b);
        return depth ? `${n(b)} times the air pressure on Earth, as in our sea at ${n(l)} metres${l > DEEPEST ? '. Deeper than our deepest trench' : view === 'enceladus' && depth > 40 ? '. Whales on Earth dive that deep. Weak gravity makes for a gentle sea' : ''}` : 'None. There is no air';
      } },
      { type: 'readout', id: 'water', label: 'How much water', value: () => `About ${view === 'europa' ? `${(seaVolume(m) / EARTH_SEA).toFixed(1)} times all the seas on Earth, in a world smaller than our Moon` : `${n((seaVolume(m) / EARTH_SEA) * 100)}% of the seas on Earth, in a world you could drive across in a few hours`}` },
      { type: 'readout', id: 'know', label: 'How do we know?', value: () => (view === 'europa' ? 'Jupiter’s magnetism stirs up a matching field in something salty under the ice. In 2022 the Juno craft measured the ice by its faint radio glow: about 29 km, give or take 10' : 'The moon rocks very slightly as it goes round. It rocks too much for ice frozen to the rock below, so the shell must be floating') },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The layers are drawn to scale. ${view === 'europa' ? 'The size of the sea is a best guess: ice and water together are thought to be 80 to 170 km deep' : 'The ice averages about 20 km, and thins to around 5 at the south pole, where this dive is made. The cutaway shows the average'}. The surface is drawn, not photographed, and south is up` },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'plume') {
      if (playing && !app.engine.travelling) secs = secs + dt * 6 > SPAN ? -SPAN : secs + dt * 6;
      const v = app.engine.view;
      if (v.mode === 'orbit' && v.target.kind === 'point' && v.target.name === 'Cassini') v.target.pos = craft();
    }
    app.engine.marks.marks = view === 'plume' ? [{ pos: craft(), color: '#f0c15a', px: 15 }] : [{ pos: km(0, moon().radiusKm - depth, 0), color: '#ffd98a', px: 18 }];
    const key = `${view}/${view === 'plume' ? secs.toFixed(0) : depth}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, priority = 110, offset = 6): Label => ({ key, text, dir: sub(p, f.eye), kind: 'place', priority, offset });
    if (view === 'plume') return [tag('oc-c', 'Cassini', craft(), 120, 10), tag('oc-s', 'Saturn', km(saturn[0], 64000, saturn[2]), 100, -20)];
    const m = moon(), R = m.radiusKm, face = (r: number, up: number, side: number): Vec3 => { const c = r * Math.cos(up); return km(c * Math.SQRT1_2, r * Math.sin(up), c * Math.SQRT1_2 * side); };
    return [
      tag('oc-p', 'Probe', km(0, R - depth, 0), 120, 10), tag('oc-r', 'Rock', face((R - m.floor) * 0.72, 0.1, 1), 105, -8),
      tag('oc-w', 'Salt water', face(R - (m.ice + m.floor) / 2, -0.35, -1), 112, view === 'europa' ? 8 : -8), tag('oc-i', 'Ice', face(R, 0.35, -1), 111, -20),
      ...(m.iron ? [tag('oc-f', 'Iron', km(0, 0, 0), 104, -8)] : []),
    ];
  },
};
