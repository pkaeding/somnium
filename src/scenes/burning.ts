import { FUELS, LOST, MIDDLE, step, TONNES, YOU } from '../core/burning';
import { rng } from '../core/galaxy';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const MANY = 260, P = '#ff9a6b', NEU = '#9ec5ff';
let view = 'crowd';
let k = 0;
let fuel: (typeof FUELS)[number] = FUELS[2];
let running = true;
let last = 0;
let time = 0;
let joined = 0;
let flash = { at: [0, 0, 0] as Vec3, age: 9 };
let wait = 3;
let at = new Float32Array(0);
let v = new Float32Array(0);
/** Positions for the chain: each particle's place at the start and end of each join. p is a proton, n a neutron. */
const pair = (x: number, y: number, kinds: string): { kind: string; p: Vec3 }[] => [...kinds].map((kind, i) => { const a = (i / kinds.length) * 2 * Math.PI + 0.5, r = kinds.length > 1 ? 0.09 * (kinds.length > 2 ? 1.25 : 1) : 0; return { kind, p: [x + r * Math.cos(a), y + r * Math.sin(a), 0] }; });
const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
function chain(): { kind: string; p: Vec3 }[] {
  const { n, f } = step(k), done = f > 0.7, go = f / 0.7, out: { kind: string; p: Vec3 }[] = [];
  for (const y of n < 2 ? [0.55, -0.55] : [0]) {
    if (n === 0) out.push(...(done ? pair(0, y, 'pn') : [...pair(mix(-0.9, -0.06, go), y, 'p'), ...pair(mix(0.9, 0.06, go), y, 'p')]));
    else if (n === 1) out.push(...(done ? pair(0, y, 'pnp') : [...pair(mix(-0.05, -0.08, go), y, 'pn'), ...pair(mix(0.9, 0.08, go), y, 'p')]));
    else if (done) { out.push(...pair(0, 0, 'pnpn'), ...pair(mix(0.1, 0.9, (f - 0.7) / 0.3), 0.3, 'p'), ...pair(mix(-0.1, -0.9, (f - 0.7) / 0.3), -0.3, 'p')); }
    else out.push(...pair(0, mix(0.55, 0.09, go), 'pnp'), ...pair(0, mix(-0.55, -0.09, go), 'pnp'));
  }
  return out;
}
const span = (y: number) => (y > 1e9 ? `${Math.round(y / 1e9)} billion years` : y > 1e6 ? `${Math.round(y / 1e6)} million years` : `${(Math.round(y / 1000) * 1000).toLocaleString('en-US')} years`);

export const burning: SceneDef = {
  id: 'why-the-sun-shines', q: null, title: 'Why the Sun shines', question: 'What keeps the Sun burning?',
  answer: [
    'It isn’t burning. Fire would have used it up in about 5,000 years. Deep inside, the Sun is joining hydrogen into helium. This is nuclear fusion, and a little of the weight goes missing. That missing weight is sunshine.',
    'Joining is hard, because hydrogen’s centres push each other away. Even at 15 million degrees they nearly always bounce. An average one waits billions of years for its turn.',
    'That is lucky for us. It is why the Sun is slow and steady, and has shone long enough for life to grow up.',
  ],
  perView: true,
  setup(app) {
    view = 'crowd'; k = 0; fuel = FUELS[2]; running = true; time = 0; joined = 0; flash = { at: [0, 0, 0], age: 9 }; wait = 3;
    const r = rng(41); at = new Float32Array(MANY * 3); v = new Float32Array(MANY * 3);
    for (let i = 0; i < MANY * 3; i++) { at[i] = (r() * 2 - 1) * 1.15; v[i] = (r() + r() + r() - 1.5) * 1.5; }
    app.rate(0);
    app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 3 });
  },
  views: ([['crowd', 'In the middle of the Sun'], ['chain', 'Step by step']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => { view = id; k = 0; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The furnace', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } })),
  controls: (app) => [
    ...(view === 'chain' ? [{ type: 'slider' as const, id: 'k', label: 'Join', min: 0, max: 3, step: 0.01, get: () => k, set: (x: number) => { k = x; running = false; }, format: (x: number) => `${step(x).n + 1} of 3` }] : []),
    { type: 'toggle', id: 'run', label: view === 'chain' ? 'Play' : 'Let them fly', get: () => running, set: (x) => { running = x; if (x && k >= 3) k = 0; } },
    ...(view === 'chain' ? [
      { type: 'readout' as const, id: 'now', label: 'Now', value: () => ['Two protons, the centres of hydrogen, meet. One turns into a neutron, and they stick. This is the hard one: a proton waits billions of years for it', 'A third proton joins. That takes about four seconds', 'Two of these meet, make helium, and set two protons free to start again. That takes some 400 years'][step(k).n]! },
      { type: 'readout' as const, id: 'lost', label: 'What goes missing?', value: () => `The helium weighs ${(LOST * 100).toFixed(1)}% less than the four hydrogens that went into it. The rest has turned into light` },
    ] : [
      { type: 'readout' as const, id: 'joined', label: 'Joined so far', value: () => `${joined === 0 ? 'None yet' : `${joined}`}. All the rest just bounced` },
      { type: 'choice' as const, id: 'fuel', label: 'If the Sun ran on', options: FUELS.map((x) => ({ value: x.id, label: x.label })), get: () => fuel.id, set: (x: string) => { fuel = FUELS.find((y) => y.id === x)!; app.refresh(); } },
      { type: 'readout' as const, id: 'last', label: 'It could shine for', value: () => `About ${span(fuel.years)}. ${{ coal: 'That is hardly longer than the pyramids have stood', shrink: 'That was the best idea of the 1800s. But the rocks on Earth are far older than that', hydrogen: 'It has used up nearly half of them' }[fuel.id]}` },
      { type: 'readout' as const, id: 'gentle', label: 'Surprisingly gentle', value: () => `Size for size, the Sun’s middle gives off less warmth than you do: about ${MIDDLE} watts for each cubic metre, against some ${YOU.toLocaleString('en-US')} for a person. It’s more like a compost heap. There is just a great deal of it` },
    ]),
    { type: 'readout', id: 'tonnes', label: 'Every second', value: () => `600 million tonnes of hydrogen are joined, and ${Math.round(TONNES / 1e6)} million tonnes of that turn into light. The Sun will hardly notice` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (view === 'chain' ? 'The steps are the real ones, the main way that the Sun does it. Colours and sizes are only signs. Two tiny particles that fly off in the first join aren’t drawn' : 'A sketch. Real protons are far smaller for the room they have, and a join would be so rare that you’d wait for ages. Here there is one every few seconds') },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (app.engine.travelling) return;
    if (view === 'chain') {
      if (running) { k = Math.min(3, k + dt * 0.22); if (k >= 3) running = false; }
      const all = chain(), of = (kind: string) => new Float32Array(all.filter((x) => x.kind === kind).flatMap((x) => x.p)), { f: g } = step(k);
      app.engine.motes.sets = [{ at: of('p'), color: P, px: 31, alpha: 1 }, { at: of('n'), color: NEU, px: 31, alpha: 1 }];
      app.engine.marks.marks = g > 0.7 && g < 0.95 ? (step(k).n < 2 ? [0.55, -0.55] : [0]).map((y) => ({ pos: onStage([0, y, 0]), color: '#fff2c0', px: 150 * (1 - (g - 0.7) / 0.25) + 10 })) : []; return;
    }
    if (running) {
      time += dt; flash.age += dt; wait -= dt;
      for (let i = 0; i < MANY * 3; i++) { at[i]! += v[i]! * dt; if (Math.abs(at[i]!) > 1.15) { at[i] = Math.sign(at[i]!) * 1.15; v[i] = -v[i]!; } }
      // Neighbours push each other aside.
      for (let i = 0; i < MANY; i++) for (let j = i + 1; j < MANY; j++) {
        const [x, y, z] = [0, 1, 2].map((c) => at[i * 3 + c]! - at[j * 3 + c]!) as [number, number, number], d2 = x * x + y * y + z * z; if (d2 > 0.012 || d2 < 1e-9) continue;
        const near = (v[i * 3]! - v[j * 3]!) * x + (v[i * 3 + 1]! - v[j * 3 + 1]!) * y + (v[i * 3 + 2]! - v[j * 3 + 2]!) * z; if (near >= 0) continue;
        [x, y, z].forEach((c, n) => { v[i * 3 + n]! -= (near * c) / d2; v[j * 3 + n]! += (near * c) / d2; });
        if (wait <= 0 && Math.abs(at[i * 3]!) < 0.9 && Math.abs(at[i * 3 + 1]!) < 0.9) { wait = 4.5; joined++; flash = { at: [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!], age: 0 }; }
      }
    }
    app.engine.motes.sets = [{ at, color: P, px: 20, alpha: 0.95 }]; app.engine.marks.marks = flash.age < 1.6 ? [{ pos: onStage(flash.at), color: '#fff2c0', px: 130 * (1 - flash.age / 1.6) + 6 }] : [];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'crowd') return flash.age < 1.6 ? [tag('bu-f', 'Joined!', flash.at, 26)] : [];
    const { n, f: g } = step(k); if (g <= 0.7) return []; const name = ['Heavy hydrogen', 'Light helium', 'Helium'][n]!; return (n < 2 ? [0.55, -0.55] : [0]).map((y, i) => tag(`bu-${i}`, name, [0, y - 0.2, 0], 16));
  },
};
