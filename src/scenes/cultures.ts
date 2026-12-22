import { bestNight, members, middle, nameOf, patternMiddle, sharing, type Figure } from '../core/cultures';
import { localSolarHour } from '../core/search';
import { starPos } from '../core/stars';
import { AU_PER_PC } from '../core/units';
import { dot, scale } from '../core/vec';
import type { OrbitView } from '../core/view';
import { CULTURES, PATTERNS } from '../data/cultures';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const SHOW_FOR = 5;
let data: Map<string, Figure[]> | null = null;
let loading: Promise<void> | null = null;
let who = 3;
let pattern = 0;
let english = true;
let cycling = true;
let shownFor = 0;
let night = 0;
/** Goes up on every visit, so a slow download cannot act on a scene that has been left. */
let visit = 0;

const load = (): Promise<void> => (loading ??= fetch(`${import.meta.env.BASE_URL}data/cultures.json`).then(async (r) => {
  if (!r.ok) throw new Error(String(r.status));
  data = new Map(((await r.json()) as { id: string; figures: Figure[] }[]).map((c) => [c.id, c.figures]));
}).catch((e) => { loading = null; throw e; }));
const culture = () => CULTURES[who]!;
const figures = (k = who): Figure[] => data?.get(CULTURES[k]!.id) ?? [];
const found = (app: App, k = who): number[] => sharing(app.engine.catalog, figures(k), PATTERNS[pattern]!);

/** Draw this people's figures. Lone stars get a ring, as there is nothing to join. */
function draw(app: App): void {
  const { engine: e } = app, all = figures();
  e.constellations.use(all);
  e.constellations.highlight = app.viewId === 'same' ? found(app)[0] ?? -1 : all.findIndex((f) => f.english === culture().face);
  e.marks.marks = all.flatMap((f) => { const m = members(f); return m.length === 1 ? [{ pos: scale(starPos(e.catalog, m[0]!), AU_PER_PC), color: '#8fb4ff', px: 16, alpha: 0.7, ring: true }] : []; });
}
function ground(app: App, instant: boolean): void {
  const c = culture(), f = figures().find((x) => x.english === c.face);
  if (!f) return;
  const b = bestNight(new Date(app.today).getUTCFullYear(), c.lat, c.lon, middle(app.engine.catalog, f));
  night = b.ms;
  app.time(b.ms);
  app.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: c.lat, lon: c.lon }, az: b.az, alt: Math.max(28, Math.min(62, b.alt)), fov: 85 }, instant);
}
function together(app: App, instant: boolean): void {
  const p = PATTERNS[pattern]!, d = patternMiddle(p);
  // Beside the Sun, looking outward.
  const v: OrbitView = { mode: 'orbit', target: { kind: 'point', name: p.name, pos: [d[0] * 1000, d[1] * 1000 + 30, d[2] * 1000], min: 1 }, yaw: Math.atan2(d[2], -d[0]), pitch: Math.asin(-d[1]), dist: 1000, fov: p.fov };
  app.go(v, instant);
}
/** Run once the figures are here. */
const ready = (app: App, then: () => void): void => {
  if (data) { then(); return; }
  const mine = visit;
  load().then(() => { if (mine === visit) then(); }).catch(() => { if (mine === visit) app.toast('The star figures could not be loaded. Check your connection and try again.'); });
};
const pick = (app: App, k: number): void => { who = k; shownFor = 0; if (app.viewId === 'same') draw(app); else app.showView('sky'); };
const line = (app: App, k: number): string => {
  const f = found(app, k).map((i) => nameOf(figures(k)[i]!));
  if (CULTURES[k]!.id === 'maori' && PATTERNS[pattern]!.id === 'pleiades') f.unshift('Matariki');
  return f.length ? f.slice(0, 2).join('; also ') : 'Nothing in this record';
};
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const cultures: SceneDef = {
  id: 'cultures', q: null, title: 'Other people’s skies', question: 'What pictures did other people see in the stars?',
  answer: [
    'Everyone had the same stars, and everyone joined them up differently. Where the Greeks saw a hunter’s belt, others saw a cat’s cradle, three sons, a sail or the handle of a tool.',
    'The pictures were rarely just pictures. They told people when to plant, when the river would rise, where an island lay, and how to behave.',
    'Some groups are so striking that people far apart picked out the same ones. The Pleiades are almost always a crowd: girls, nurses, a pack of dogs.',
    'You can only draw what you can see. The Southern Cross never rises in Lapland, and southern Australia only ever sees the end of the Big Dipper’s handle.',
  ],
  setup(app) {
    visit++;
    // The Greek figures are the ones most visitors know, so open on others.
    who = 3; pattern = 0; english = true; cycling = true; shownFor = 0;
    app.rate(0);
    app.options({ constellations: true, constellationNames: false, starNames: false, orbits: false, bodyNames: false, deepSky: false, limitMag: 6 });
    app.engine.constellations.use([]);
  },
  views: [
    { id: 'sky', label: 'Under their sky', go: (a, i) => ready(a, () => { draw(a); ground(a, i); }) },
    { id: 'same', label: 'Same stars, eight stories', go: (a, i) => { shownFor = 0; cycling = true; ready(a, () => { draw(a); together(a, i); }); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'who', label: 'Whose sky', options: CULTURES.map((c, i) => ({ value: String(i), label: c.name })), get: () => String(who), set: (v) => { cycling = false; pick(app, Number(v)); } },
    { type: 'readout', id: 'where', label: 'Standing at', value: () => (app.viewId === 'sky' ? `${culture().place.replace(/^t/, 'T')}, in ${MONTH[new Date(app.engine.clock.ms).getUTCMonth()]}` : 'Nowhere on Earth: this view has no horizon') },
    { type: 'readout', id: 'use', label: 'What the sky was for', value: () => culture().use },
    { type: 'readout', id: 'source', label: 'How we know', value: () => culture().source },
    { type: 'choice', id: 'pattern', label: 'Compare', options: PATTERNS.map((p, i) => ({ value: String(i), label: p.name })), get: () => String(pattern), set: (v) => { pattern = Number(v); app.showView('same'); } },
    { type: 'toggle', id: 'cycle', label: 'Go through all eight', get: () => cycling && app.viewId === 'same', set: (v) => { if (v && app.viewId !== 'same') app.showView('same'); cycling = v; shownFor = 0; } },
    { type: 'toggle', id: 'english', label: 'Names in English', get: () => english, set: (v) => { english = v; } },
    ...CULTURES.map((c, k) => ({ type: 'readout' as const, id: `as-${c.id}`, label: `To the ${c.name.replace('Ancient Greek, now worldwide', 'Greeks')}`.replace('To the Chinese', 'In China').replace('To the Indian (Vedic)', 'In India').replace('To the Hawaiian', 'In Hawaiʻi'), value: () => line(app, k) })),
    { type: 'slider', id: 'hour', label: 'Time of night', min: -4, max: 8, step: 0.05, get: () => (app.viewId === 'sky' ? (app.engine.clock.ms - night) / 3600e3 : 0), set: (v) => { if (app.viewId !== 'sky') app.showView('sky'); app.time(night + v * 3600e3); },
      format: () => { const h = localSolarHour(app.engine.clock.ms, culture().lon); return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')} by the Sun`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The stars and the horizon are real, for this year. Centuries ago the sky was turned slightly from this. The joining lines are one version of each people’s figures; tellers and books differ, and these eight are a few of hundreds' },
  ],
  labels(app, f) {
    const { engine: e } = app, all = figures();
    if (e.travelling || !all.length || f.limitMag < 3) return [];
    const up = f.site ? f.site.state.up : null, hot = e.constellations.highlight;
    return all.flatMap((x, i): Label[] => {
      const d = middle(e.catalog, x);
      if (up && dot(d, up) < 0.02) return [];
      const text = (english ? x.english || x.own : x.own || x.english);
      return [{ key: `f-${culture().id}-${i}`, text, dir: d, kind: i === hot ? 'place' : 'constellation', priority: i === hot ? 97 : 50 + Math.min(30, members(x).length), offset: 14 }];
    });
  },
  tick(app, f) {
    if (app.viewId !== 'same' || !cycling || !data || app.engine.travelling) return;
    shownFor += f.dt;
    if (shownFor < SHOW_FOR) return;
    shownFor = 0;
    for (let n = 1; n <= CULTURES.length; n++) { const k = (who + n) % CULTURES.length; if (found(app, k).length) { who = k; break; } }
    draw(app);
  },
};
