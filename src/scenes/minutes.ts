import { rng } from '../core/galaxy';
import { ALL, FROM, heat, HELIUM, joined, neutrons, TO } from '../core/minutes';
import { kmToAu } from '../core/units';
import type { Vec3 } from '../core/vec';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const BOX = 1.45, LAST = Math.round(neutrons(275) * ALL / 2) * 2, SPOTS: Vec3[] = [[0.035, 0.03, 0], [-0.035, 0.03, 0.02], [0.03, -0.035, 0.02], [-0.03, -0.03, -0.02]];
let log = 0;
let running = true;
let last = 0;
let time = 0;
let seed = new Float32Array(0);
const secs = () => 10 ** log;
const clock = (t: number) => (t < 60 ? `${t < 10 ? t.toFixed(1) : Math.round(t)} seconds` : `${(t / 60).toFixed(1)} minutes`);
/** A steady wander inside the box, different for each. */
const roam = (i: number, k: number): number => { const p = seed[i * 6 + k]!, v = seed[i * 6 + 3 + k]!, x = (((p + time * v) % 2) + 2) % 2; return BOX * (2 * Math.abs(x - 1) - 1); };
/** Numbers 0 to LAST are the neutrons that survive; each pair takes two protons, from the far end of the list. */
const nucleus = (i: number): [number, number] | null => (i < LAST ? [i >> 1, i & 1] : i >= ALL - LAST ? [(ALL - 1 - i) >> 1, 2 + ((ALL - 1 - i) & 1)] : null);

export const minutes: SceneDef = {
  id: 'first-three-minutes', q: null, title: 'The first few minutes', question: 'What happened in the first few minutes?',
  answer: [
    'The first helium was made. One second after the start, the whole universe was hundreds of times hotter than the middle of the Sun, a glare of light with loose protons and neutrons in it. As it cooled, they stuck together.',
    'This is called Big Bang nucleosynthesis. It could start only after three minutes or so. Before that, light was so fierce that it knocked every pair apart. By twenty minutes, all was too cool and thin to go on.',
    'Three quarters of the weight stayed as hydrogen, and one quarter became helium, with a trace of lithium. That is just what we find in the oldest gas in the sky. It is one of the best proofs that there was a Big Bang. Carbon, oxygen and gold had to wait for the stars.',
  ],
  setup(app) {
    log = 0; running = true; time = 0; const r = rng(1948); seed = Float32Array.from({ length: ALL * 6 }, (_, i) => (i % 6 < 3 ? r() * 2 : (r() - 0.5) * 0.9)); app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 0 });
    const E: [Vec3, Vec3][] = [], b = BOX * 1.06; for (const p of [-b, b]) for (const q of [-b, b]) E.push([[-b, p, q], [b, p, q]], [[p, -b, q], [p, b, q]], [[p, q, -b], [p, q, b]]);
    E.forEach((e, i) => app.engine.lines.set(`fm-${i}`, { space: 'world', color: '#8fb8ff', width: 1.2, alpha: 0.28, pts: e.map(onStage) }));
  },
  views: [{ id: 'box', label: 'A box of the Big Bang', go: (a: App, i: boolean) => a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 9.6, yaw: -Math.PI / 2 + 0.4, pitch: 0.28, fov: 45 }, i) }],
  controls: () => [
    { type: 'slider', id: 't', label: 'Since the start', min: Math.log10(FROM), max: Math.log10(TO), step: 0.005, get: () => log, set: (v) => { log = v; running = false; }, format: () => clock(secs()) },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (v) => { running = v; if (v && log >= Math.log10(TO)) log = 0; } },
    { type: 'readout', id: 'heat', label: 'How hot', value: () => { const h = heat(secs()); return `${h > 1e9 ? `${(h / 1e9).toFixed(1)} billion` : `${Math.round(h / 1e7) * 10} million`} degrees. The Sun’s middle is 15 million`; } },
    { type: 'readout', id: 'what', label: 'What is going on', value: () => { const t = secs(); return t < 6 ? 'Protons and neutrons still turn into each other, but less and less. Protons are lighter, so they win' : t < 190 ? 'The swapping has stopped. Neutrons on their own fall apart, one by one. Light still breaks up every pair that forms' : t < 360 ? 'Now pairs hold. Neutrons and protons rush together into helium' : 'It’s over. Nearly every neutron is safe inside helium, and it’s too cool and thin for more'; } },
    { type: 'readout', id: 'count', label: 'Neutrons', value: () => `${Math.round(neutrons(Math.min(secs(), 275)) * 100)} in every 100 particles${joined(secs()) >= 1 ? ', all locked up in helium' : ''}` },
    { type: 'readout', id: 'helium', label: 'Helium, by weight', value: () => `${Math.round(HELIUM * joined(secs()) * 100)}%` },
    { type: 'readout', id: 'you', label: 'And you?', value: () => 'The hydrogen in your body was here then. Nearly every proton in it is as old as the universe' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The heat, the neutrons and the helium follow the known history to within a few per cent. The steps on the way, such as deuterium, are left out. The real box would be swelling fast, and for each particle here there would be more than a billion bits of light' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { log = Math.min(Math.log10(TO), log + dt * 0.16); if (log >= Math.log10(TO)) running = false; }
    const t = secs(); time += dt * (0.25 + 0.75 * (1 - log / Math.log10(TO))); const n = Math.max(LAST, Math.round(neutrons(t) * ALL)), k = joined(t), p: number[] = [], q: number[] = [], glow: number[] = [];
    for (let i = 0; i < ALL; i++) {
      const at: [number, number, number] = [roam(i, 0), roam(i, 1), roam(i, 2)], nu = nucleus(i);
      if (nu) { const [c, s] = nu, e = SPOTS[s]!, own = Math.min(1, Math.max(0, k * 1.6 - (c / (LAST / 2)) * 0.6)), w = own * own * (3 - 2 * own); for (let a = 0; a < 3; a++) at[a] = at[a]! + (roam(c * 2, a) * (1 - 0.04) + e[a]! * 1.3 - at[a]!) * w; if (s === 0 && w > 0.98) glow.push(...at); }
      (i < n ? q : p).push(...at);
    }
    const hot = Math.max(0, 1 - log / 2.3), sets = [{ at: Float32Array.from(p), color: '#ff8a5a', px: 13, alpha: 0.95 }, { at: Float32Array.from(q), color: '#7fb0ff', px: 13, alpha: 0.95 }];
    if (glow.length) sets.push({ at: Float32Array.from(glow), color: '#ffe08a', px: 40, alpha: 0.35 }); if (hot > 0.02) sets.push({ at: new Float32Array([0, 0, 0]), color: '#cfe0ff', px: 900, alpha: 0.35 * hot }); app.engine.motes.sets = sets;
  },
};
