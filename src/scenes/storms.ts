import { auroraEdge } from '../core/aurora';
import { position } from '../core/ephemeris';
import { front, speedOf, STORM, STORMS, warning } from '../core/storms';
import { kmToAu } from '../core/units';
import { sub } from '../core/vec';
import { STORM_YEARS } from '../data/storms';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { orbitView } from './solar';
import type { SceneDef } from './types';

let storm = STORM('may2024');
let hours = 0;
let running = true;
const END = 1.12;
const num = (n: number): string => Math.round(n).toLocaleString('en-US');
const put = (app: App): void => { app.engine.storm.front = front(storm, hours); };

const journey = (app: App, instant: boolean): void => {
  app.chart(null);
  app.engine.aurora.visible = false;
  app.engine.storm.visible = true;
  app.options({ orbits: true, bodyNames: true, starNames: false, only: ['sun', 'mercury', 'venus', 'earth', 'moon'], enlarge: 100 });
  app.time(storm.when ?? app.today);
  app.rate(0);
  hours = 0;
  running = true;
  // From the side, with the Sun left and Earth right.
  const e = position('earth', app.engine.clock.ms);
  app.go({ ...orbitView('sun', 1.75, (Math.atan2(-e[2], e[0]) * 180) / Math.PI - 72, 26), target: { kind: 'between', a: 'sun', b: 'earth', t: 0.5 } }, instant);
};
const ring = (app: App, instant: boolean): void => {
  app.chart(null);
  const { aurora, storm: cloud } = app.engine;
  cloud.visible = false;
  Object.assign(aurora, { visible: true, eyes: false, kp: storm.kp });
  app.options({ orbits: false, bodyNames: false, starNames: false, only: ['earth', 'sun'], enlarge: 1 });
  app.time(storm.when ?? app.today);
  app.rate(0);
  app.go(orbitView('earth', kmToAu(21000), 172, 48, { lockSun: true }), instant);
};
const year = (t: number): (typeof STORM_YEARS)[number] => STORM_YEARS[Math.max(0, Math.min(STORM_YEARS.length - 1, Math.round(t) - STORM_YEARS[0]![0]))]!;
const LAST = STORM_YEARS[STORM_YEARS.length - 1]![0];
let mark = 2024;
const record = (app: App): void => app.chart({ title: 'Stormy years', alt: 'Graphs from 1932 to now of the number of strong magnetic storm days each year, and of the Sun’s radio glow, which rises and falls about every eleven years', height: 400, lift: false,
  draw: (c) => drawRecord(c, { from: STORM_YEARS[0]![0], to: LAST, cursor: mark, ticks: [1940, 1960, 1980, 2000, 2020], tick: String, rows: [
    { name: 'The Sun’s radio glow', color: '#f0c15a', value: (t) => year(t)[2], say: (v) => `${num(v)} units in ${mark}` },
    { name: 'Days with a strong storm', color: '#7fe3a1', value: (t) => year(t)[1], say: (v) => `${num(v)} in ${mark}` },
  ] }) });

export const solarStorms: SceneDef = {
  id: 'solar-storms', q: null, title: 'Storms from the Sun', question: 'Could a solar storm switch off the lights?',
  answer: [
    'It has happened. In March 1989 a solar storm blacked out the Canadian province of Quebec within two minutes, and it took hours to bring the power back.',
    'Now and then the Sun hurls out a billion tonnes or more of its own gas, threaded with magnetism. This is a coronal mass ejection. If the cloud comes our way it shakes Earth’s magnetic field in a geomagnetic storm, and that drives electric currents through the ground and into long power lines.',
    'It cannot hurt you on the ground. The air and the magnetic field see to that. The danger is to the things we have come to lean on: power grids, satellites, radio and satellite navigation.',
    'Satellites watch the Sun all day, so we usually get a day or more of warning that a cloud is coming. How bad it will be depends on which way its magnetism points, and that is only known in the last hour or less, as it sweeps past a watching spacecraft.',
  ],
  setup(app) {
    storm = STORM('may2024');
    mark = 2024;
    app.options({ constellations: false });
  },
  views: [
    { id: 'journey', label: 'The journey', go: journey },
    { id: 'ring', label: 'When it hits', go: ring },
    { id: 'record', label: 'Stormy years', go: (a) => { a.engine.storm.visible = a.engine.aurora.visible = false; a.options({ orbits: false, bodyNames: false, only: ['sun'], enlarge: 1 }); a.rate(0); a.go(orbitView('sun', kmToAu(3.2e6), 40, 8), true); record(a); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'storm', label: 'Which storm', options: STORMS.map((s) => ({ value: s.id, label: s.name })), get: () => storm.id, set: (v) => { storm = STORM(v); app.showView(app.viewId === 'record' ? 'journey' : app.viewId); } },
    { type: 'slider', id: 'hours', label: 'Hours since it left the Sun', min: 0, max: 1, step: 0.005, get: () => hours / storm.hours / END, set: (v) => { if (app.viewId !== 'journey') app.showView('journey'); running = false; hours = v * storm.hours * END; put(app); }, format: (v) => num(v * storm.hours * END) },
    { type: 'readout', id: 'trip', label: 'Its journey', value: () => `About ${num(storm.hours)} hours, at an average of ${num(Number(speedOf(storm).toPrecision(2)))} km a second${storm.id === 'usual' ? '' : '. The flash that went with it took 8 minutes'}` },
    { type: 'readout', id: 'warn', label: 'Last sure warning', value: () => `About ${Math.max(5, Math.round(warning(storm) / 5) * 5)} minutes, from spacecraft 1.5 million km sunward of us` },
    { type: 'readout', id: 'did', label: 'What it does', value: () => storm.did },
    { type: 'readout', id: 'lights', label: 'The ring of lights', value: () => `Overhead down to about ${auroraEdge(storm.kp).toFixed(0)}° magnetic latitude, and seen low in the sky from farther still${storm.id === 'carrington' ? '. The scale stops at 9, and this storm went well past it' : ''}` },
    { type: 'slider', id: 'mark', label: 'Year', min: STORM_YEARS[0]![0], max: LAST, step: 1, get: () => mark, set: (v) => { mark = v; if (app.viewId !== 'record') app.showView('record'); else record(app); }, format: String },
    { type: 'readout', id: 'often', label: 'How often?', value: () => 'The Sun gets busy about every 11 years, and storms come with it. One like 1859 may come once in a century or in several. The guesses differ a lot. Tree rings hold signs of far stronger blasts, as in the year 774' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The travel times are rounded and the cloud is a sketch: a real one is far too thin to see. Planets and Sun are drawn too big. The yearly record is measured' },
  ],
  labels: (app, f) => (app.viewId === 'journey' && !app.engine.travelling && app.engine.storm.front > 0.12 && app.engine.storm.front < 0.85 ? [{ key: 'cloud', text: 'The cloud', dir: sub(((e) => [e[0] * app.engine.storm.front, e[1], e[2] * app.engine.storm.front] as typeof e)(f.pos.get('earth')!), f.eye), kind: 'place', priority: 95, offset: -26 }] : []),
  tick(app, f) {
    if (app.viewId !== 'journey' || app.engine.travelling) return;
    if (running) { hours = Math.min(storm.hours * END, hours + f.dt * 6); if (hours >= storm.hours * END) running = false; }
    put(app);
  },
};
