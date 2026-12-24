import { at, iceShare, sample, seaDrop, sunAt, type Climate } from '../core/iceage';
import { atLocalSolarHour } from '../core/search';
import { sub } from '../core/vec';
import type { App } from '../ui/app';
import { drawRecord, type Row } from '../ui/record';
import { above, ground, route } from './earthview';
import type { SceneDef } from './types';

const JUNE = Date.UTC(2026, 5, 21);
let data: Climate | null = null;
let loading: Promise<void> | null = null;
const load = (): Promise<void> => (loading ??= fetch(`${import.meta.env.BASE_URL}data/climate.json`).then(async (r) => {
  if (!r.ok) throw new Error(`Could not load the climate records (${r.status})`);
  data = (await r.json()) as Climate;
}).catch((e: Error) => { loading = null; throw e; }));
const num = (n: number, d = 0): string => n.toLocaleString('en-US', { maximumFractionDigits: d });
const wait = 'Loading…';

/** Time on show, thousands of years ago. */
let ka = 20;
let running = false;
let drawn = '';
const globe = (app: App, instant: boolean, lat: number, lon: number, radii: number): void => {
  app.chart(null);
  app.engine.oldEarth.era = 'ice';
  // Midsummer in the north, so that the ice is in daylight.
  app.time(atLocalSolarHour(JUNE, lon, 11));
  app.rate(0);
  app.go(above(app.engine.clock.ms, lat, lon, radii), instant);
};
const start = (app: App, then: () => void): void => {
  app.options({ orbits: false, bodyNames: false, starNames: false, only: ['earth', 'sun'] });
  running = false;
  drawn = '';
  const id = app.scene?.id;
  load().then(() => { if (app.scene?.id === id || !id) then(); }).catch((e: Error) => app.toast(e.message));
};
const share = (): number => (data ? iceShare(at(data.ocean, ka)) : 0);

// ---- a million years of them ----
const ROWS: Row[] = [
  { name: 'Shape of the orbit', color: '#c9a7f5', value: (t) => at(data!.orbit.e, t), say: (v) => `${(v * 100).toFixed(1)}% off round` },
  { name: 'Tilt of the axis', color: '#9fd6cf', value: (t) => at(data!.orbit.tilt, t), say: (v) => `${((v * 180) / Math.PI).toFixed(1)}°` },
  { name: 'June sunlight in the far north', color: '#f0c15a', value: (t) => sunAt(data!, t), say: (v) => `${num(v)} W/m²` },
  { name: 'Ice on land', color: '#e9f3ff', value: (t) => at(data!.ocean, t), say: (v) => `${Math.round(iceShare(v) * 100)}% of the peak` },
  { name: 'Temperature in Antarctica', color: '#ff9a7a', value: (t) => (t > 800 ? null : at(data!.antarctica, t)), say: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)}°C` },
];
const SPANS = { recent: 450, long: 2000 };
let span: keyof typeof SPANS = 'recent';
const record = (app: App): void => {
  const from = SPANS[span];
  app.chart({ title: 'What the sky did, and what the ice did', alt: 'Graphs over time of the shape of Earth’s orbit, the tilt of its axis, June sunlight in the far north, the amount of ice, and Antarctic temperature', height: 560, lift: false,
    draw: (c) => { if (data) drawRecord(c, { rows: ROWS, from, to: 0, cursor: ka, ticks: from > 1000 ? [2000, 1500, 1000, 500, 0] : [400, 300, 200, 100, 0], tick: (t) => (t === 0 ? 'now' : t >= 1000 ? `${t / 1000} million` : `${t},000`) }); } });
};
const redraw = (app: App, key: string, draw: (a: App) => void): void => { if (data && key !== drawn) { drawn = key; draw(app); } };

export const iceAges: SceneDef = {
  id: 'ice-ages', q: null, title: 'The ice ages', question: 'Why do ice ages come and go?',
  answer: [
    'Because Earth’s path and lean keep changing, very slowly, as the Moon and the other planets tug on us. The orbit goes from nearly round to slightly oval. The axis nods between about 22 and 24.5 degrees, and wobbles like a top. These are the Milankovitch cycles, named after Milutin Milanković, who worked out what they do.',
    'None of this changes the year’s total sunlight much. It changes where and when the light falls. What matters most is summer in the far north, where there is land for ice to sit on. If summers are too weak to melt last winter’s snow, it piles up year on year, for thousands of years.',
    'The sky only sets the beat. Earth makes it loud: white ice throws sunlight back, and cold seas soak up carbon dioxide, so cooling brings more cooling.',
    'Twenty thousand years ago ice up to about 3 km thick lay over Canada and northern Europe. So much water was locked up that the sea stood over 120 metres lower, and people could walk from Siberia to Alaska.',
  ],
  setup(app) {
    ka = 20;
    span = 'recent';
    start(app, () => { if (app.viewId === 'record') record(app); });
  },
  views: [
    { id: 'america', label: 'North America', go: (a, i) => globe(a, i, 52, -95, 3.3) },
    { id: 'europe', label: 'Europe', go: (a, i) => globe(a, i, 54, 15, 2.6) },
    { id: 'bridge', label: 'Siberia to Alaska', go: (a, i) => globe(a, i, 62, -170, 2.2) },
    { id: 'record', label: 'The beat', go: (a, i) => { globe(a, i, 65, -60, 3.6); drawn = ''; if (data) record(a); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'ka', label: 'Thousands of years ago', min: -800, max: 0, step: 0.5, get: () => -ka, set: (v) => { running = false; ka = -v; }, format: (v) => (v === 0 ? 'now' : num(-v)) },
    { type: 'buttons', id: 'run', label: 'Let it run', actions: [
      { id: 'go', label: 'Last 450,000 years', run: () => { ka = 450; running = true; } },
      { id: 'thaw', label: 'The last thaw', run: () => { ka = 22; running = true; } },
      { id: 'stop', label: 'Stop', run: () => { running = false; } },
    ] },
    { type: 'readout', id: 'ice', label: 'Extra ice, against the peak', value: () => (data ? `${Math.round(share() * 100)}%` : wait) },
    { type: 'readout', id: 'sea', label: 'Sea level', value: () => (data ? (share() < 0.04 ? 'About as now' : `Roughly ${num(Math.round(seaDrop(share()) / 5) * 5)} metres lower`) : wait) },
    { type: 'readout', id: 'sun', label: 'June sunlight in the far north', value: () => { if (!data) return wait; const p = Math.round((sunAt(data, ka) / sunAt(data, 0) - 1) * 100); return p === 0 ? 'The same as now' : `${Math.abs(p)}% ${p > 0 ? 'stronger' : 'weaker'} than now`; } },
    { type: 'choice', id: 'span', label: 'Graphs go back', options: [{ value: 'recent', label: '450,000 years' }, { value: 'long', label: '2 million years' }], get: () => span, set: (v) => { span = v as keyof typeof SPANS; drawn = ''; if (app.viewId !== 'record') app.showView('record'); } },
    { type: 'readout', id: 'beat', label: 'A riddle', value: () => 'Until about a million years ago the ice came and went every 41,000 years, in step with the tilt. Then it slowed to about every 100,000. Nobody is sure why. Choose 2 million years to see it' },
    { type: 'readout', id: 'next', label: 'And the next one?', value: () => 'Left alone, ice might begin to build again some 10,000 to 50,000 years from now. Studies find that the carbon dioxide we have added is enough to put it off, possibly for 100,000 years' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The graphs are measured, or worked out from the orbit. On the globe, the greatest extent is a published map. The stages between are only sketched, by how much ice the sea-floor record shows in all' },
  ],
  labels: (app, f) => (app.engine.travelling || app.viewId === 'record' || share() < 0.75 ? [] : ([['Laurentide ice sheet', 56, -88], ['Scandinavian ice sheet', 64, 20], ['Dry land: Beringia', 66, -169], ['Dry land: Doggerland', 54.6, 3]] as const).flatMap(([text, lat, lon]) => {
    const g = ground(f, lat, lon);
    return g.seen ? [{ key: `ice-${lat}`, text, dir: sub(g.at, f.eye), kind: 'place' as const, priority: 90 }] : [];
  })),
  tick(app, f) {
    if (running && data) { ka = Math.max(0, ka - f.dt * (ka > 24 ? 12 : 1.6)); if (ka === 0) running = false; }
    app.engine.oldEarth.ice = share();
    if (app.viewId === 'record') redraw(app, `${span}/${ka.toFixed(1)}`, record);
  },
};

// ---- the last cold snap ----
/** Years ago. */
let years = 12500;
const [COLD, WARM] = [12900, 11700];
type Cause = 'water' | 'impact' | 'volcano';
let cause: Cause = 'water';
const CASES: Record<Cause, { yes: string; no: string; view: string }> = {
  water: { view: 'The leading idea',
    yes: 'Fresh water from the melting ice poured into the North Atlantic. It floated on the salty sea and slowed the current that carries warmth north. The level of a vast meltwater lake in Canada dropped at about the right time, and the ice age has other sudden cold spells like this one',
    no: 'Which way the water went is still argued over, and it may have needed help from shifting winds and weaker sunlight' },
  impact: { view: 'Rejected by most researchers in the field, and still defended by a few',
    yes: 'There is a spike of platinum in Greenland ice from about then, and some teams report tiny glass beads and diamonds in soil of that age at many sites',
    no: 'No crater of the right age is known. Other teams could not repeat several of the finds, or explain them in ordinary ways, and the platinum may be from a volcano. And cold spells like this had happened many times before, with no impact' },
  volcano: { view: 'Possible helper, doubtful as the main cause',
    yes: 'Volcanoes can cool the world, and ice cores hold sulphur from big eruptions around that time',
    no: 'The best known suspect, Laacher See in Germany, has been dated to over a century before the cold began. Haze from one eruption clears in a few years, and this cold lasted 1,200' },
};
const temp = (y: number): number => sample(data!.greenland, y);
const snap = (app: App): void => app.chart({ title: 'Temperature at the top of Greenland', alt: 'Graph of Greenland temperature from 18,000 to 8,000 years ago, with a sudden cold spell between 12,900 and 11,700 years ago', height: 400, lift: false,
  draw: (c) => { if (data) drawRecord(c, { rows: [{ name: 'From layers of ice', color: '#ff9a7a', value: temp, say: (v) => `${v.toFixed(0)}°C` }], from: 18000, to: 8000, cursor: years, ticks: [18000, 16000, 14000, 12000, 10000, 8000], tick: (t) => num(t), bands: [{ from: COLD, to: WARM, name: 'Younger Dryas' }] }); } });
const when = (y: number): string =>
  y > 14700 ? 'Deep cold, near the end of the ice age' : y > COLD ? 'A sudden warm spell. The ice is melting fast' :
  y > WARM ? 'The Younger Dryas: back into the cold, for some 1,200 years' : y > 11300 ? 'It ends in a rush, warming by around 10 degrees in a lifetime or less' : 'The steady warm times that all of farming and history belong to';

export const coldSnap: SceneDef = {
  id: 'younger-dryas', q: null, title: 'The last cold snap', question: 'Did a comet bring back the ice age?',
  answer: [
    'Probably not, though the idea is famous. As the last ice age was ending, some 12,900 years ago, the warming suddenly went into reverse round the North Atlantic. The cold lasted about 1,200 years and ended even faster than it began. It is named the Younger Dryas, after an Arctic flower whose leaves turn up in mud from that time.',
    'Most researchers think the cause was here on Earth: meltwater upsetting the ocean’s currents. A small group argues that pieces of a comet struck or burst in the air. Pick each idea below to see the case for it and against it.',
    'Compare it with the asteroid that ended the dinosaurs. That one left a crater, and a layer of strange metal all round the world. Big claims need that sort of evidence, and so far this one does not have it.',
  ],
  setup(app) {
    years = 12500;
    cause = 'water';
    start(app, () => { if (app.viewId === 'record') snap(app); });
    const flow = (key: string, places: [number, number][]) => app.engine.lines.set(key, { space: 'world', color: '#6fc3ff', width: 4, trail: true, pts: (f) => (app.viewId === 'map' && cause === 'water' ? route(f, places) : []) });
    flow('north-way', [[58, -108], [64, -122], [69, -135], [74, -130], [80, -90], [83, -40], [80, -5], [72, -8]]);
    flow('east-way', [[50, -95], [47, -86], [45, -75], [49, -65], [47, -55], [50, -42]]);
  },
  views: [
    { id: 'record', label: 'The record', go: (a) => { a.engine.oldEarth.era = 'ice'; drawn = ''; if (data) snap(a); a.time(atLocalSolarHour(JUNE, -45, 11)); a.rate(0); a.go(above(a.engine.clock.ms, 58, -60, 3.2), true); } },
    { id: 'map', label: 'The map', go: (a, i) => globe(a, i, 62, -65, 2.9) },
  ],
  controls: () => [
    { type: 'slider', id: 'years', label: 'Years ago', min: -18000, max: -8000, step: 50, get: () => -years, set: (v) => { years = -v; }, format: (v) => num(-v) },
    { type: 'readout', id: 'when', label: 'Then', value: () => when(years) },
    { type: 'readout', id: 'temp', label: 'At the top of Greenland', value: () => (data ? `${num(temp(years))}°C on average. The last few centuries there: about ${num(temp(500))}°C` : wait) },
    { type: 'choice', id: 'cause', label: 'What might have caused it?', options: [{ value: 'water', label: 'Meltwater' }, { value: 'impact', label: 'A comet or asteroid' }, { value: 'volcano', label: 'A volcano' }], get: () => cause, set: (v) => { cause = v as Cause; } },
    { type: 'readout', id: 'yes', label: 'For', value: () => CASES[cause].yes },
    { type: 'readout', id: 'no', label: 'Against', value: () => CASES[cause].no },
    { type: 'readout', id: 'standing', label: 'Where it stands', value: () => CASES[cause].view },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The temperatures are worked out from the ice itself, smoothed. They are for Greenland, and most places changed far less. On the map the ice is a sketch, and the two water routes are the ones most argued over' },
  ],
  labels: (app, f) => (app.engine.travelling || app.viewId !== 'map' ? [] : ([['Where the ice was drilled', 72.6, -38.5, true], ['Laacher See', 50.4, 7.3, cause === 'volcano'], ['Lake Agassiz', 52, -98, cause === 'water']] as const).flatMap(([text, lat, lon, on]) => {
    const g = ground(f, lat, lon);
    return on && g.seen ? [{ key: `yd-${lat}`, text, dir: sub(g.at, f.eye), kind: 'place' as const, priority: 90 }] : [];
  })),
  tick(app) {
    ka = years / 1000;
    app.engine.oldEarth.ice = share();
    if (app.viewId === 'record') redraw(app, String(years), snap);
  },
};
