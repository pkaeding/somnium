import { earthAt, earthPhase, earthWidth, goodNight, HOMES, lastSunrise, nextCover, nextTurn, phaseName, sunUp, wander, WIDER, type Home } from '../core/dream';
import type { App } from '../ui/app';
import { drawRecord } from '../ui/record';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const HOUR = 3600e3, DAY = 24 * HOUR, MONTH = 29.53;
let home: Home = HOMES[0]!;
/** Sunrise that the month on show is counted from. */
let dawn = 0;
let drawn = '';
let bob = { low: 0, high: 0 };
let covered = '';

const at = (app: App) => app.engine.clock.ms;
const degrees = (v: number) => `${Math.abs(v).toFixed(0)}°`;
function start(app: App, ms: number): void {
  dawn = lastSunrise(home, ms);
  bob = wander(home, dawn);
  drawn = '';
  app.time(ms);
}
function stand(app: App, instant: boolean): void {
  const e = earthAt(home, at(app));
  app.options({ orbits: false, enlarge: 1, only: null, bodyNames: true, starNames: false, constellations: true, constellationNames: false });
  // Keep the ground in shot, so that Earth can be seen to hold still above it.
  app.go({ mode: 'surface', site: { kind: 'body', body: 'moon', lat: home.lat, lon: home.lon }, az: home.id === 'far' ? 90 : e.az, alt: home.id === 'near' ? 27 : home.id === 'edge' ? 9 : 24, fov: home.id === 'near' ? 74 : home.id === 'edge' ? 40 : 75 }, instant);
}
function chart(app: App): void {
  app.chart({ title: 'One day on the Moon (grey: the horizon)', alt: `Height of the Sun and of Earth over one lunar day. The Sun climbs, sets after two weeks and stays down for two more. Earth ${home.id === 'far' ? 'is never up' : 'stays at almost the same height throughout'}`, height: 190, lift: true,
    draw: (c) => drawRecord(c, { from: 0, to: MONTH, cursor: Math.max(0, Math.min(MONTH, (at(app) - dawn) / DAY)), ticks: [0, 7.4, 14.8, 22.1, 29.5], tick: (t) => (t ? `day ${Math.round(t)}` : 'sunrise'), rows: [
      { name: 'Sun', color: '#ffd98a', value: (t) => sunUp(home, dawn + t * DAY), say: (v) => (v > 0 ? `${degrees(v)} up` : 'down'), range: [-90, 90] },
      { name: 'Earth', color: '#8fc7ff', value: (t) => earthAt(home, dawn + t * DAY).alt, say: (v) => (v > 0 ? `${degrees(v)} up` : 'down'), range: [-90, 90] }] }) });
}

export const dream: SceneDef = {
  id: 'dream', q: null, title: 'Kepler’s dream', question: 'What if you lived on the Moon?',
  answer: [
    'Earth would hang in your sky and never rise or set. The Moon keeps one face toward us, so from any spot on that face Earth stays put while the Sun and stars pass slowly behind it.',
    'Johannes Kepler worked this out in “Somnium”, The Dream, a story published in 1634. A boy is told about Levania, which is the Moon. Its people on the near side call Earth “Volva”, because they can see it turning. Those on the far side never see it at all.',
    'Volva has phases, always the opposite of the Moon’s. When we have a new moon, they have a full Earth, almost four times as wide as our full moon. It is also a clock: continents come round once a day.',
    'A day lasts about a month: two weeks of sunlight, then two weeks of night. With no air the sky is black even at noon, although in the glare your eyes would struggle to see any stars.',
    'Kepler gave his Moon water and living things, which it does not have. The sky he got right, more than three hundred years before anyone stood there to look.',
  ],
  setup(app) {
    home = HOMES[0]!;
    covered = `Next hides the whole Sun on ${app.formatDate(nextCover(app.today))}. On Earth we call it a total eclipse of the Moon`;
    start(app, goodNight(home, app.today));
    app.rate(2 * HOUR / 1000);
    // The way your home faces. It uses drawn places: an enlarged moon is drawn farther out than it is.
    app.engine.lines.set('sight', { space: 'world', color: '#8fc7ff', width: 2, alpha: 0.9, pts: (f) => (app.viewId === 'space' ? [f.pos.get('moon')!, f.pos.get('earth')!] : []) });
  },
  views: [
    { id: 'ground', label: 'Standing on the Moon', go: (a, i) => { stand(a, i); chart(a); } },
    { id: 'close', label: 'Earth through binoculars', go: (a, i) => {
      if (home.id === 'far') { home = HOMES[0]!; start(a, goodNight(home, a.today)); }
      a.options({ orbits: false, enlarge: 1, only: null, bodyNames: true, constellations: false, starNames: false });
      a.go({ mode: 'surface', site: { kind: 'body', body: 'moon', lat: home.lat, lon: home.lon }, az: 0, alt: 40, fov: 6, track: 'earth' }, i); chart(a);
    } },
    { id: 'space', label: 'Why Earth stays put', go: (a, i) => {
      a.options({ orbits: true, enlarge: 6, only: ['earth', 'moon'], bodyNames: true, constellations: false, starNames: false });
      a.go(orbitView('earth', 0.024, 30, 60), i); chart(a);
    } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'home', label: 'Where you live', options: HOMES.map((h) => ({ value: h.id, label: h.name })), get: () => home.id, set: (v) => { home = HOMES.find((h) => h.id === v)!; start(app, goodNight(home, app.today)); app.showView('ground', true); } },
    { type: 'slider', id: 'day', label: 'Time since sunrise', min: 0, max: MONTH, step: 0.02, get: () => (at(app) - dawn) / DAY, set: (v) => { app.rate(0); app.time(dawn + v * DAY); }, format: (v) => `${v.toFixed(1)} Earth days` },
    { type: 'readout', id: 'earth', label: 'Earth', value: () => {
      const e = earthAt(home, at(app)), p = earthPhase(at(app));
      if (home.id === 'far') return 'Always below your horizon. You would have to travel a quarter of the way round the Moon to find out it exists';
      if (e.alt < -1) return 'Just below the horizon, for now';
      return `${phaseName(p)}, ${Math.round(p.lit * 100)}% lit, ${degrees(e.alt)} above the horizon`;
    } },
    { type: 'readout', id: 'sun', label: 'Sun', value: () => { const n = nextTurn(home, at(app)), d = (n.ms - at(app)) / DAY; return `${n.rises ? 'Night. The Sun rises' : 'Day. The Sun sets'} in ${d < 1.5 ? `${Math.round(d * 24)} hours` : `${d.toFixed(1)} Earth days`}`; } },
    { type: 'readout', id: 'bob', label: 'How far Earth wanders', value: () => home.id === 'far' ? 'It stays out of sight all month' : home.id === 'edge'
      ? `From ${degrees(bob.low)} below the horizon to ${degrees(bob.high)} above it, once a month. The edge is the only place with an earthrise you can wait for`
      : `Between ${degrees(bob.low)} and ${degrees(bob.high)} up over a month. The Moon’s path is a slightly tilted oval, so it nods a little as it goes` },
    { type: 'readout', id: 'size', label: 'How big it looks', value: () => `${earthWidth(at(app)).toFixed(1)}° wide, ${WIDER.toFixed(1)} times as wide as the Moon looks to us` },
    { type: 'buttons', id: 'jump', label: 'Go to', actions: [
      { id: 'night', label: 'A bright Earth at night', run: () => { start(app, goodNight(home, app.today)); app.refreshView(); } },
      { id: 'eclipse', label: 'Earth covering the Sun', run: () => { if (home.id !== 'near') home = HOMES[0]!; app.rate(0); start(app, nextCover(app.today)); app.showView('close'); } },
    ] },
    { type: 'readout', id: 'covered', label: 'When Earth covers the Sun', value: () => covered },
  ],
  tick(app) {
    const ms = at(app);
    if (ms > dawn + MONTH * DAY && app.engine.clock.playing) { dawn = lastSunrise(home, ms); bob = wander(home, dawn); }
    const key = `${home.id}|${dawn}|${Math.round((ms - dawn) / DAY * 5)}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
