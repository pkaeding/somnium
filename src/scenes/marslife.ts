import { airTemp, clockAt, GALE, PULL, ROUND_THE_CLOCK, seasonAngle, seasonOf, SOL_MS, sunAway, whenSeason, WINDOW_DAYS, YEAR_SOLS } from '../core/marslife';
import { moonOffset, position } from '../core/ephemeris';
import { bodyAltAz } from '../core/search';
import { formatLightTime, KM_PER_AU } from '../core/units';
import { addScaled, dist, dot, len, norm } from '../core/vec';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

let view = 'day';
/** Midnight at Gale crater, and the hours since. An hour here is 1/24 of a Martian day. */
let midnight = 0;
let hour = 17.6;
let spring = 0;
let sol = 0;
let age = 30;
let running = false;
let last = 0;
let drawn = '';
const HOUR = SOL_MS / 24;
const now = (app: App) => app.engine.clock.ms;
const at = (id: 'sun' | 'phobos' | 'deimos' | 'earth', ms: number) => bodyAltAz('mars', id, GALE.lat, GALE.lon, ms);
const hhmm = (h: number) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const way = (az: number) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(az / 45) % 8]!;
const written = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const set = (app: App): void => app.time(view === 'year' ? spring + sol * SOL_MS : midnight + hour * HOUR);
/** Is Phobos in the shadow of Mars? */
function shaded(ms: number): boolean { const s = norm(position('mars', ms)), p = moonOffset('phobos', ms), d = dot(p, s); return d > 0 && len(addScaled(p, s, -d)) * KM_PER_AU < 3390; }
/** An evening with Phobos climbing in the west, high enough to be more than a thin crescent. */
function rising(from: number): number {
  for (let h = 0; h < 24 * 12; h += 0.1) { const t = from + h * HOUR, p = at('phobos', t); if (p.alt > 28 && p.alt < 36 && at('sun', t).alt < -10 && at('sun', t).az > 180 && at('phobos', t + HOUR / 4).alt > p.alt) return t; }
  return from + 20 * HOUR;
}
const site = { kind: 'body', body: 'mars', ...GALE } as const;
function face(app: App, instant: boolean): void {
  if (view === 'moons') { app.go({ mode: 'surface', site, az: app.engine.width < app.engine.height ? 298 : 272, alt: 30, fov: 82 }, instant); return; }
  const s = at('sun', now(app));
  app.go({ mode: 'surface', site, az: s.az, alt: Math.max(12, Math.min(50, s.alt)), fov: 72 }, instant);
}
function chart(app: App): void {
  if (view === 'day') app.chart({ title: 'Warmth of the air through the day', alt: `Coldest before dawn at about 70 degrees below zero, warmest in mid-afternoon near zero. Now ${airTemp(hour).toFixed(0)}`, height: 130, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: 24, cursor: hour, ticks: [0, 6, 12, 18, 24], tick: (t) => `${t}:00`, rows: [{ name: 'Air', color: '#ff9e61', value: airTemp, say: (v) => `${v.toFixed(0).replace('-', '−')} °C`, range: [-80, 10] }] }) });
  else if (view === 'year') { const sun = (d: number) => (1.5237 / sunAway(spring + d * SOL_MS)) ** 2; app.chart({ title: 'Sunlight through the Martian year', alt: `Sunlight is weakest in northern spring, and strongest in northern autumn. Now ${(sun(sol) * 100).toFixed(0)}% of the average`, height: 130, lift: true, draw: (c) => drawRecord(c, {
    from: 0, to: YEAR_SOLS, cursor: sol, ticks: [97, 283, 443, 592], tick: (t) => seasonOf(seasonAngle(spring + t * SOL_MS), false), rows: [{ name: 'Sunlight. Seasons are the north’s', color: '#f0c15a', value: sun, say: (v) => `${(v * 100).toFixed(0)}%`, range: [0.7, 1.3] }] }) }); }
  else app.chart(null);
}

export const marsLife: SceneDef = {
  id: 'mars-life', q: null, title: 'Living on Mars', question: 'What would it be like to live on Mars?',
  answer: [
    'Oddly familiar, and quite deadly. The day is only 40 minutes longer than ours. There are seasons, dawn frosts, dust storms, and sunsets, which are blue. But the air is a hundred times too thin, you can’t breathe it, and an ordinary night is as cold as the middle of Antarctica in winter.',
    'You would weigh about a third of what you do now. A year lasts 687 days, so birthdays come round half as often.',
    'Two small moons cross the sky. The nearer, Phobos, goes round so fast that it rises in the west and sets in the east, twice on most days.',
    'You could never chat with home. Words take from 3 to 22 minutes to get there, and as long to come back.',
  ],
  perView: true,
  setup(app) {
    midnight = app.today - clockAt(app.today, GALE.lon) * HOUR; hour = 17.6; age = 30; running = false; drawn = '';
    spring = whenSeason(app.today - YEAR_SOLS * SOL_MS, 0); sol = (app.today - spring) / SOL_MS;
    app.rate(0);
  },
  views: ([['day', 'A day in Gale crater'], ['moons', 'Two odd moons'], ['year', 'A year']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = ''; running = id !== 'day';
    const day = a.today - clockAt(a.today, GALE.lon) * HOUR;
    midnight = day; hour = 17.6;
    if (id === 'moons') { const t = rising(day), k = Math.floor((t - day) / SOL_MS); midnight = day + k * SOL_MS; hour = (t - midnight) / HOUR; }
    a.inset(id === 'moons' ? { view: { mode: 'surface', site, az: 270, alt: 0, fov: 0.55, track: 'phobos' }, title: 'Phobos, up close' } : null);
    a.options(id === 'year' ? { orbits: true, bodyNames: true, starNames: false, only: ['sun', 'earth', 'mars'], enlarge: 900, deepSky: false, limitMag: 5 } : { orbits: false, bodyNames: id === 'moons', starNames: false, only: null, enlarge: 1, deepSky: false, limitMag: 6 });
    set(a);
    if (id === 'year') a.go({ mode: 'orbit', target: { kind: 'body', id: 'sun' }, dist: 5.2 * (a.engine.width < a.engine.height ? 1.45 : 1), yaw: -1.2, pitch: 1.05, fov: 45 }, i);
    else face(a, i);
  } })),
  controls: (app) => {
    const clock = { type: 'slider' as const, id: 'hour', label: 'Time of day there', min: 0, max: 24, step: 0.05, get: () => hour, set: (v: number) => { hour = v; running = false; set(app); if (view === 'day') face(app, true); }, format: hhmm };
    const run = { type: 'toggle' as const, id: 'run', label: 'Keep it moving', get: () => running, set: (v: boolean) => { running = v; } };
    const home = { type: 'readout' as const, id: 'call', label: 'Calling home', value: () => `${formatLightTime(dist(position('mars', now(app)), position('earth', now(app))))} for your words to arrive, and the same for the answer` };
    if (view === 'day') return [
      clock, run,
      { type: 'readout', id: 'sky', label: 'Outside', value: () => { const s = at('sun', now(app)).alt; return s > 12 ? 'A butterscotch sky, from fine dust in the air. The Sun looks two-thirds as wide as at home' : s > -1 ? 'The Sun is low, and the sky round it has turned blue. The dust that reddens the day lets blue light through straight ahead' : s > -14 ? 'A long twilight. Dust high up goes on catching the light' : 'Night, with more stars than most people on Earth ever see'; } },
      { type: 'readout', id: 'warm', label: 'The air', value: () => `${airTemp(hour).toFixed(0).replace('-', '−')} °C, and under 1% as thick as ours. Outside you need a suit, or your blood would boil at body heat` },
      { type: 'readout', id: 'weight', label: 'Your weight', value: () => `${(PULL * 100).toFixed(0)}% of what it is now. If you weigh 70 kilos at home, the scales would say ${(70 * PULL).toFixed(0)}` },
      { type: 'readout', id: 'late', label: 'Keeping time', value: () => `The day is 24 h 39 min 35 s. People who run the rovers on Mars time get up 40 minutes later every day, and go right round the clock in ${ROUND_THE_CLOCK.toFixed(0)} days` },
      home,
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The Sun is where it would be over Gale crater, where the rover Curiosity landed in 2012. The clock splits the Martian day into 24, so each hour is a little long. The warmth is a smooth curve through the usual high and low, about 0 and −70 °C. The ground is made up' },
    ];
    if (view === 'moons') {
      const line = (id: 'phobos' | 'deimos') => { const p = at(id, now(app)), up = at(id, now(app) + 6e5).alt > p.alt; return p.alt < 0 ? 'Below the horizon' : `${p.alt.toFixed(0)}° up in the ${way(p.az)}, ${up ? 'climbing' : 'sinking'}`; };
      return [
        clock, run,
        { type: 'readout', id: 'phobos', label: 'Phobos', value: () => `${line('phobos')}${at('phobos', now(app)).alt > 0 && shaded(now(app)) ? '. It is in the shadow of Mars, so the close-up is dark' : ''}` },
        { type: 'readout', id: 'fast', label: 'Why it goes the wrong way', value: () => 'It circles Mars in 7 h 39 min, much quicker than Mars turns. So it overtakes the ground below, rises in the west, and is up for only about four hours. In the evening it starts as a crescent and grows as it climbs, until the shadow of Mars swallows it' },
        { type: 'readout', id: 'deimos', label: 'Deimos', value: () => line('deimos') },
        { type: 'readout', id: 'slow', label: 'And that one hardly moves', value: () => 'It takes 30 hours, a little longer than the Martian day. So it creeps across from east to west, and stays up for more than two and a half days' },
        { type: 'readout', id: 'fate', label: 'What will become of them', value: () => 'Phobos is spiralling in. In some tens of millions of years it will break up, and may give Mars a ring. Deimos is slowly drifting away' },
        { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The size, speed and height of the paths are real. Where each moon is along its path on a given night is not. In the main view Phobos goes on shining in the shadow of Mars, when really it would vanish. Both are really lumpy, and are drawn as balls here' },
      ];
    }
    return [
      { type: 'slider', id: 'sol', label: 'Day of the Martian year', min: 0, max: 668, step: 1, get: () => sol, set: (v) => { sol = v; running = false; set(app); }, format: (v) => `${Math.floor(v) + 1} of 669` },
      run,
      { type: 'readout', id: 'date', label: 'On Earth it is', value: () => written(now(app)) },
      { type: 'readout', id: 'season', label: 'The season', value: () => { const a = seasonAngle(now(app)); return `${seasonOf(a, false)[0]!.toUpperCase()}${seasonOf(a, false).slice(1)} in the north, ${seasonOf(a, true)} in the south${a > 180 && a < 330 ? '. Dust storms are likely, and every few years one covers the whole planet' : ''}`; } },
      { type: 'readout', id: 'uneven', label: 'Uneven seasons', value: () => 'Mars has a much more oval path than ours. Northern spring lasts 193 of its days, and autumn only 143' },
      { type: 'slider', id: 'age', label: 'If on Earth you are', min: 1, max: 100, step: 1, get: () => age, set: (v) => { age = v; }, format: (v) => String(v) },
      { type: 'readout', id: 'mars-age', label: 'On Mars you would be', value: () => ((age * 365.2564) / 686.98).toFixed(1) },
      home,
      { type: 'readout', id: 'window', label: 'Going home', value: () => `You can’t leave when you like. The planets line up for the trip only every ${(WINDOW_DAYS / 30.44).toFixed(0)} months, and it takes six months or more` },
      { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The planets are where they are on that date, drawn far too big. Dates and seasons are good to within a day. Numbering the days from northern spring is how scientists do it' },
    ];
  },
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t;
    if (running && !app.engine.travelling) {
      if (view === 'year') sol = (sol + dt * 18) % YEAR_SOLS;
      else { hour += dt * (view === 'moons' ? 0.35 : 0.8); if (hour >= 24) { hour -= 24; if (view === 'moons') midnight += SOL_MS; } }
      set(app);
      if (view === 'day' && app.engine.view.mode === 'surface') { const s = at('sun', now(app)); Object.assign(app.engine.view, { az: s.az, alt: Math.max(12, Math.min(50, s.alt)) }); }
    }
    const inset = app.engine.inset?.view;
    if (view === 'moons' && inset?.mode === 'surface') { const p = at('phobos', now(app)); Object.assign(inset, { az: p.az, alt: p.alt }); }
    const key = `${view}/${view === 'year' ? sol.toFixed(0) : hour.toFixed(1)}`; if (key !== drawn) { drawn = key; chart(app); }
  },
};
