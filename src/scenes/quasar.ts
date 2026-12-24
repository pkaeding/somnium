import { rng } from '../core/galaxy';
import { raDecToWorld } from '../core/frames';
import { BRIGHTEST, edge, MILKY, most, shine } from '../core/quasar';
import { kmToAu } from '../core/units';
import { addScaled, sub, type Vec3 } from '../core/vec';
import { skyView } from '../core/view';
import type { Label } from '../render/labels';
import type { Motes } from '../render/motes';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const COUNT = { low: 3000, medium: 6000, high: 10000 } as const, JET = 700;
let view = 'near';
let weight = 8.95;
let feed = Math.log10(2.7);
let last = 0;
let time = 0;
let parts: { r: number; a: number; y: number }[] = [];
let sets: Motes[] = [];
const jitter = rng(21), spray = Array.from({ length: JET }, () => [jitter(), 2 * Math.PI * jitter(), Math.sqrt(jitter())] as const);
const suns = () => 10 ** weight, eats = () => 10 ** feed, want = () => shine(eats()), light = () => Math.min(want(), most(suns())), full = () => want() > most(suns());
const n = (v: number, k = 2): string => { for (const [m, s] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']] as const) if (v >= m) return `${Number((v / m).toPrecision(k)).toLocaleString('en-US')} ${s}`; return Number(v.toPrecision(k)).toLocaleString('en-US'); };
/** Bright near the hole, dull far out: three rings of colour. */
const BANDS = [[0.2, 0.55, '#dfeaff'], [0.55, 1.1, '#ffd08a'], [1.1, 1.9, '#d8693a']] as const;
function make(app: App): void { const c = COUNT[app.engine.quality], d = rng(12); parts = Array.from({ length: c }, () => { const r = 0.2 + 1.7 * d() ** 1.4; return { r, a: 2 * Math.PI * d(), y: (d() - 0.5) * 0.07 * r }; }); sets = [...BANDS.map(([, , color]) => ({ at: new Float32Array(3 * c), color, px: 9, alpha: 0.5, count: 0 })), { at: new Float32Array(3 * JET), color: '#8fb8ff', px: 13, alpha: 0.3 }]; }
const way = raDecToWorld(BRIGHTEST.ra, BRIGHTEST.dec);

export const quasar: SceneDef = {
  id: 'what-is-a-quasar', q: null, title: 'What is a quasar?', question: 'What is the brightest thing there is?',
  answer: [
    'A black hole having dinner. The hole itself is dark. But gas falling toward it goes round and round in an accretion disc, faster and faster, rubs together, and glows hotter than any star. For as long as the food lasts, that glow can outshine its whole galaxy hundreds of times over.',
    'All that light comes from a place not much bigger than our solar system. From far away it looks like an ordinary star, and that is what people took quasars for.',
    'Then in 1963 Maarten Schmidt worked out that one of these “stars” was over two billion light-years away. Nothing that far should have been visible in a small telescope.',
  ],
  perView: true,
  setup(app) { view = 'near'; weight = 8.95; feed = Math.log10(2.7); time = 0; make(app); app.rate(0); },
  views: [
    { id: 'near', label: 'Feed the black hole', go: (a, i) => { view = 'near'; a.engine.motes.sets = sets; a.options({ orbits: false, only: [], ground: false, constellations: false, constellationNames: false, bodyNames: false, starNames: false, deepSky: false, limitMag: 4 }); a.go({ mode: 'orbit', target: { kind: 'point', name: 'The quasar', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.2, yaw: -Math.PI / 2, pitch: 0.42, fov: 45 }, i); } },
    { id: 'sky', label: 'Find one in the sky', go: (a, i) => { view = 'sky'; a.engine.motes.sets = []; a.options({ orbits: false, only: ['sun'], ground: false, atmosphere: false, constellations: true, constellationNames: true, bodyNames: false, starNames: true, deepSky: false, limitMag: 6 }); a.go(skyView(a.today, way, raDecToWorld(0, 90), 50), i); } },
  ],
  controls: () => (view === 'near' ? [
    { type: 'slider', id: 'weight', label: 'How heavy the hole is', min: 6, max: 10, step: 0.05, get: () => weight, set: (v) => { weight = v; }, format: () => `${n(suns())} Suns` },
    { type: 'slider', id: 'feed', label: 'Feed it', min: -3, max: 2, step: 0.05, get: () => feed, set: (v) => { feed = v; }, format: () => (eats() < 0.1 ? `A Sun every ${n(1 / eats())} years` : `${n(eats())} Suns a year`) },
    { type: 'readout', id: 'light', label: 'It shines like', value: () => `${n(light())} Suns, or ${light() > MILKY ? `${n(light() / MILKY)} Milky Ways` : `${n((100 * light()) / MILKY)}% of the Milky Way`}` },
    { type: 'readout', id: 'full', label: 'Can it eat that much?', value: () => (full() ? 'No. Its own light is so fierce that it blows the food away. Choose a heavier hole, or feed it less' : `Yes. A hole this heavy could shine up to ${n(most(suns()) / light())} times brighter before its light blew the food away`) },
    { type: 'readout', id: 'size', label: 'The hole is', value: () => { const e = edge(suns()); return `${n(e)} times as wide as the distance from the Sun to the Earth${e > 60 ? '. Our planets would all fit inside' : ''}`; } },
    { type: 'readout', id: 'ours', label: 'Have we got one?', value: () => 'We have the black hole, but it is hardly eating. It may have flared up in the past. Quasars were commonest about 10 billion years ago, when there was much more loose gas about' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The numbers assume that a tenth of what falls in comes out as light, which is about usual. The picture is a sketch: the disc is not to scale, and how the jets are made is still being worked out' },
  ] : [
    { type: 'readout', id: 'where', label: 'Look in Virgo', value: () => '3C 273 is the brightest quasar in our sky. Even so, it is far too faint for the eye. A telescope with a mirror as wide as a dinner plate will show it, as a plain dot' },
    { type: 'readout', id: 'far', label: 'How far', value: () => 'About 2.4 billion light-years. It is the farthest thing most people can hope to see with their own telescope. The light left when there was nothing alive on Earth but microbes' },
    { type: 'readout', id: 'bright', label: 'How bright really', value: () => 'Over 4 trillion Suns. One of its jets is some 200,000 light-years long' },
    { type: 'readout', id: 'name', label: 'The name', value: () => 'Short for “quasi-stellar radio source”: a radio source that looks a bit like a star. Most later ones turned out to be quiet in radio, but the name stuck' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The place is exact. The dot in the ring is drawn far brighter than it would look' },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (view === 'sky') { app.engine.marks.marks = app.engine.travelling ? [] : [{ pos: addScaled(f.eye, way, 10), color: '#f0c15a', px: 40, ring: true }, { pos: addScaled(f.eye, way, 10), color: '#cfe0ff', px: 10 }]; return; }
    time += dt; const bright = Math.max(0, Math.min(1, (Math.log10(light()) - 9) / 5)), k = [0, 0, 0];
    for (const p of parts) { const b = p.r < 0.55 ? 0 : p.r < 1.1 ? 1 : 2, a = p.a + (time * 0.5) / p.r ** 1.5; sets[b]!.at.set([p.r * Math.cos(a), p.y, -p.r * Math.sin(a)], 3 * k[b]!++); }
    k.forEach((c, i) => { sets[i]!.count = c; sets[i]!.alpha = (0.08 + 0.6 * bright) * [1, 0.8, 0.6][i]!; });
    const jet = sets[3]!; jet.count = bright > 0.35 ? JET : 0; for (let i = 0; i < JET; i++) { const [a, q, r] = spray[i]!, u = (a + time * 0.35) % 1, s = i % 2 ? 1 : -1, w = (0.02 + 0.13 * u) * r; jet.at.set([w * Math.cos(q), s * (0.12 + 1.75 * u), w * Math.sin(q)], 3 * i); }
    app.engine.marks.marks = [{ pos: onStage([0, 0, 0]), color: '#eaf2ff', px: 20 + 130 * bright, alpha: 0.3 + 0.7 * bright }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    if (view === 'sky') return [{ key: 'qs-3', text: '3C 273', dir: way, kind: 'place', priority: 110, offset: 24 }];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset });
    return [tag('qs-d', 'Gas, falling in', [0, 0, 1.6], 18), ...(sets[3]!.count ? [tag('qs-j', 'Jet', [0.25, 1.4, 0])] : [])];
  },
};
