import { position } from '../core/ephemeris';
import { perseidPeak, perseidRadiant, perseidZhr, streamNode } from '../core/meteors';
import { reflectedMag } from '../core/photometry';
import { atLocalSolarHour, bodyAltAz, firstTime, localSolarHour, sunAltitude } from '../core/search';
import { sunMagFrom, apparentMag } from '../core/stars';
import { altAz } from '../core/observer';
import { formatDistance } from '../core/units';
import { dist, len, scale } from '../core/vec';
import { exoSystem, siteState, type SurfaceView } from '../core/view';
import { exoOrigin, exoPlanetOffset } from '../core/exo';
import { BODY } from '../data/bodies';
import { EXO_SYSTEMS } from '../data/exoplanets';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const hhmm = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
export const home = (app: App, az: number, alt: number, fov = 85): SurfaceView =>
  ({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: app.location.lat, lon: app.location.lon }, az, alt, fov });
const skyOptions = { constellations: true, constellationNames: true, starNames: true, orbits: false } as const;
const facing = (app: App) => (app.location.lat >= 0 ? 180 : 0);

/** Day of year (0-364) while holding a local hour. */
export function setDay(app: App, day: number, hour: number): void {
  const y = new Date(app.engine.clock.ms).getUTCFullYear();
  app.time(atLocalSolarHour(Date.UTC(y, 0, 1, 12) + day * DAY, app.location.lon, hour));
}
export const dayOfYear = (ms: number) => Math.floor((ms - Date.UTC(new Date(ms).getUTCFullYear(), 0, 1)) / DAY);

export const seasonsSky: SceneDef = {
  id: 'seasons-sky', q: 6, title: 'Through the year', question: 'Why do we see different constellations at different times of year?',
  answer: [
    'At night you face away from the Sun. As Earth goes round the Sun, “away from the Sun” points at a different part of the sky, so Orion owns the evenings in January and Scorpius does in July.',
    'The stars have not moved. “From space” looks past the Sun to Earth and on to the constellations beyond it: those are the ones the night side faces. The ones behind you are up in the daytime, lost in the glare. Drag the date and watch the backdrop change.',
  ],
  setup(app) {
    app.options({ ...skyOptions, eclipticLine: true });
    app.rate(0);
    setDay(app, 14, 22);
  },
  views: [
    { id: 'ground', label: 'From the ground, 10 pm', go: (a, i) => { a.options({ orbits: false, enlarge: 1, only: null }); a.inset(null); a.go(home(a, facing(a), 38), i); } },
    { id: 'space', label: 'From space', go: (a, i) => {
      a.options({ orbits: true, enlarge: 900, only: ['sun', 'earth'] });
      a.inset({ title: 'The 10 pm sky', view: home(a, facing(a), 42, 95), options: { constellationNames: false, enlarge: 1, only: null } });
      a.go({ ...orbitView('earth', 2.6, 0, 16, { lockSun: true }), fov: 62 }, i);
    } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'day', label: 'Time of year', min: 0, max: 364, step: 1, get: () => dayOfYear(app.engine.clock.ms), set: (v) => setDay(app, v, 22), format: () => { const d = new Date(app.engine.clock.ms); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; } },
    { type: 'toggle', id: 'lines', label: 'Constellation figures', get: () => app.engine.options.constellations, set: (v) => app.options({ constellations: v, constellationNames: v }) },
    { type: 'buttons', id: 'jump', label: 'Compare', actions: [
      { id: 'jan', label: 'January', run: () => setDay(app, 14, 22) }, { id: 'apr', label: 'April', run: () => setDay(app, 104, 22) },
      { id: 'jul', label: 'July', run: () => setDay(app, 195, 22) }, { id: 'oct', label: 'October', run: () => setDay(app, 287, 22) },
    ] },
  ],
};

export const nightSky: SceneDef = {
  id: 'night-sky', q: 7, title: 'Through the night', question: 'Why do we see different constellations at different times of night?',
  answer: [
    'Because Earth is turning. The whole sky seems to wheel around one still point: the spot above Earth\'s axis, marked almost exactly by Polaris in the north. Stars rise in the east, climb, and set in the west, 15 degrees every hour.',
    'Stars close to the pole never set. They are called circumpolar. Those further out come and go. Over a year the two effects combine: each star rises four minutes earlier every night, which adds up to a full turn in a year.',
  ],
  setup(app) {
    app.options({ ...skyOptions, equatorLine: true });
    app.time(atLocalSolarHour(app.today, app.location.lon, 21));
    app.rate(900);
  },
  views: [
    { id: 'pole', label: 'Face the pole', go: (a, i) => a.go(home(a, a.location.lat >= 0 ? 0 : 180, Math.min(60, Math.abs(a.location.lat) * 0.85)), i) },
    { id: 'east', label: 'Face east', go: (a, i) => a.go(home(a, 90, 30), i) },
    { id: 'equator', label: 'Face the equator', go: (a, i) => a.go(home(a, facing(a), 38), i) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'hour', label: 'Hours after noon', min: 0, max: 24, step: 0.05, get: () => (localSolarHour(app.engine.clock.ms, app.location.lon) + 12) % 24,
      set: (v) => { const noon = atLocalSolarHour(app.engine.clock.ms - 12 * 3600e3, app.location.lon, 12); app.time(noon + v * 3600e3); app.rate(0); },
      format: () => `${hhmm(localSolarHour(app.engine.clock.ms, app.location.lon))} local solar time` },
    { type: 'toggle', id: 'air', label: 'Daylight (turn off to see stars at noon)', get: () => app.engine.options.atmosphere, set: (v) => app.options({ atmosphere: v }) },
    { type: 'toggle', id: 'ground', label: 'Ground (turn off to see below the horizon)', get: () => app.engine.options.ground, set: (v) => app.options({ ground: v }) },
  ],
};

const upcomingPeak = (ms: number) => {
  const y = new Date(ms).getUTCFullYear();
  const p = perseidPeak(y);
  return p < ms - 20 * DAY ? perseidPeak(y + 1) : p;
};
let boost = 60;
export const perseids: SceneDef = {
  id: 'perseids', q: 8, title: 'The Perseids', question: 'Are the Perseids in one place, and we pass through them once per year?',
  answer: [
    'Half right. We do pass through once a year, at the same place in our orbit, every August. But the debris is not a cloud sitting there. It is a river of grit strung all the way round the 133-year orbit of comet Swift-Tuttle, always flowing. Each year Earth cuts across it and meets different grains.',
    'The river comes down steeply through our path, and we hit it nearly head-on at 59 km a second. All the grains travel in parallel, so by perspective they seem to spray from one point, the radiant, in the constellation Perseus.',
    'The grains shown are a model of the stream. The orbit, the crossing date and the radiant are calculated from the comet\'s real path.',
  ],
  setup(app) {
    app.options({ orbits: true, enlarge: 700, constellations: false });
    app.engine.stream.visible = true;
    app.time(upcomingPeak(app.today) - 45 * DAY);
    app.rate((DAY / 1000) * 5);
  },
  views: [
    { id: 'stream', label: 'Crossing the stream', go: (a, i) => { a.options({ orbits: true, enlarge: 700, constellations: false, constellationNames: false, meteors: false, starNames: false }); a.go(orbitView('sun', 3.3, 75, 24), i); } },
    { id: 'orbit', label: "The comet's whole orbit", go: (a, i) => { a.options({ orbits: true, enlarge: 1, constellations: false, constellationNames: false, meteors: false, starNames: false }); a.go(orbitView('sun', 105, 25, 8), i); } },
    { id: 'ground', label: 'Watch them from the ground', go: (a, i) => {
      a.options({ ...skyOptions, enlarge: 1, meteors: true });
      a.time(atLocalSolarHour(upcomingPeak(a.engine.clock.ms), a.location.lon, 3));
      a.rate(1);
      const r = perseidRadiant(a.engine.clock.ms);
      a.go(home(a, 40, 45, 90), i);
      a.engine.meteors.radiant = r.dir;
    } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'days', label: 'Days from the peak', min: -60, max: 60, step: 0.25, get: () => Math.max(-60, Math.min(60, (app.engine.clock.ms - perseidPeak(new Date(app.engine.clock.ms).getUTCFullYear())) / DAY)),
      set: (v) => { app.time(perseidPeak(new Date(app.engine.clock.ms).getUTCFullYear()) + v * DAY); app.rate(0); }, format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(0)} days` },
    { type: 'readout', id: 'gap', label: 'Earth to the middle of the stream', value: () => formatDistance(dist(position('earth', app.engine.clock.ms), streamNode.r)) },
    { type: 'readout', id: 'zhr', label: 'Meteors an hour, perfect dark sky', value: () => { const z = perseidZhr(app.engine.clock.ms); return z < 1 ? 'almost none' : `about ${z.toFixed(0)}`; } },
    { type: 'slider', id: 'boost', label: 'Speed up the meteors (ground view)', min: 1, max: 200, step: 1, get: () => boost, set: (v) => { boost = v; }, format: (v) => (v === 1 ? 'real rate' : `×${v}`) },
  ],
  tick(app) {
    app.engine.meteors.rate = (perseidZhr(app.engine.clock.ms) / 3600) * boost;
    app.engine.meteors.radiant = perseidRadiant(app.engine.clock.ms).dir;
  },
  labels: (app, f) => (app.engine.options.meteors && f.site ? [{ key: 'radiant', text: '✕ radiant', dir: app.engine.meteors.radiant, kind: 'place' as const, priority: 98 }] : []),
};

const GALE = { lat: -4.6, lon: 137.4 };
/** An evening on Mars with Earth up in a dark sky. */
export function earthFromMarsEvening(from: number): number {
  // Hop sol by sol to a stretch when Earth is well placed, then take the end of that dusk.
  const t = firstTime(from, 1800e3, 900 * DAY, (ms) => {
    const s = sunAltitude('mars', GALE.lat, GALE.lon, ms);
    return s < -14 && s > -20 && bodyAltAz('mars', 'earth', GALE.lat, GALE.lon, ms).alt > 9;
  });
  return t ?? from;
}
export const skyMars: SceneDef = {
  id: 'sky-mars', q: 9, title: 'The sky from Mars', question: 'How would the night sky look from Mars?',
  answer: [
    'The constellations are exactly the same. Mars is right next door compared with even the nearest star, so no star shifts by an amount you could notice.',
    'What changes is inside the solar system. Earth is a bright star near the Sun, seen at dusk or dawn the way we see Venus, with the Moon a fainter dot beside it. Dust makes the daytime sky butterscotch and the sunset blue. The pole star is no longer Polaris, because Mars leans in a different direction.',
  ],
  setup(app) {
    app.options({ ...skyOptions, constellationNames: true });
    app.time(earthFromMarsEvening(app.today));
    app.rate(0);
  },
  views: [
    { id: 'dusk', label: 'Evening in Gale crater', go: (a, i) => { const e = bodyAltAz('mars', 'earth', GALE.lat, GALE.lon, a.engine.clock.ms); a.go({ mode: 'surface', site: { kind: 'body', body: 'mars', ...GALE }, az: e.az, alt: 22, fov: 75 }, i); } },
    { id: 'earth', label: 'Earth through a telescope', go: (a, i) => a.go({ mode: 'surface', site: { kind: 'body', body: 'mars', ...GALE }, az: 0, alt: 0, fov: 0.1, track: 'earth' }, i) },
    { id: 'sunset', label: 'Blue sunset', go: (a, i) => {
      const t = firstTime(a.engine.clock.ms + 0.6 * DAY, 900e3, 3 * DAY, (ms) => { const s = sunAltitude('mars', GALE.lat, GALE.lon, ms); return s < 4 && s > 0 && sunAltitude('mars', GALE.lat, GALE.lon, ms + 600e3) < s; });
      if (t) a.time(t);
      const s = bodyAltAz('mars', 'sun', GALE.lat, GALE.lon, a.engine.clock.ms);
      a.go({ mode: 'surface', site: { kind: 'body', body: 'mars', ...GALE }, az: s.az, alt: 10, fov: 60 }, i);
    } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'hours', label: 'Turn the Martian day', min: -12, max: 12, step: 0.05, ...relativeHours(app, 24.66) },
    { type: 'toggle', id: 'names', label: 'Constellation figures', get: () => app.engine.options.constellations, set: (v) => app.options({ constellations: v, constellationNames: v }) },
    { type: 'readout', id: 'mag', label: 'Earth from here', value: () => { const m = position('mars', app.engine.clock.ms); const e = position('earth', app.engine.clock.ms); return `magnitude ${reflectedMag(m, e, BODY.earth.radiusKm, BODY.earth.albedo).toFixed(1)}, ${formatDistance(dist(m, e))} away`; } },
  ],
};
/** A slider that turns a planet from wherever the clock was when it was first touched. */
function relativeHours(app: App, dayHours: number) {
  let base: number | null = null;
  let v = 0;
  return {
    get: () => {
      // Forget the anchor once something else moves the clock.
      if (base !== null && Math.abs(app.engine.clock.ms - (base + (v / 24) * dayHours * 3600e3)) > 60e3) { base = null; v = 0; }
      return v;
    },
    set: (x: number) => {
      base ??= app.engine.clock.ms;
      v = x;
      app.time(base + (x / 24) * dayHours * 3600e3);
      app.rate(0);
    },
    format: (x: number) => (x === 0 ? 'now' : `${x > 0 ? '+' : ''}${x.toFixed(1)} h`),
  };
}

export const skyPluto: SceneDef = {
  id: 'sky-pluto', q: 10, title: 'The sky from Pluto', question: 'How would the night sky look from Pluto?',
  answer: [
    'Still the same constellations: even here, 40 times farther out than Earth, you have crossed about a seven-thousandth of the way to the nearest star.',
    'The Sun is a dazzling point rather than a disc, though still a few hundred times brighter than our full Moon. Its light took over four hours to arrive. All the planets you know are now faint specks hugging the Sun.',
    'Charon hangs seven times wider than our Moon and never rises or sets, because Pluto and Charon are tidally locked: they keep the same faces together. From the other side of Pluto you would never see it.',
  ],
  setup(app) {
    app.options({ ...skyOptions });
    const t = firstTime(app.today, 3600e3 * 3, 8 * DAY, (ms) => { const s = sunAltitude('pluto', 15, 5, ms); return s < 22 && s > 4; });
    app.time(t ?? app.today);
    app.rate(0);
  },
  views: [
    { id: 'charon', label: 'Charon overhead', go: (a, i) => a.go({ mode: 'surface', site: { kind: 'body', body: 'pluto', lat: 15, lon: 5 }, az: 0, alt: 40, fov: 62, track: 'charon' }, i) },
    { id: 'sun', label: 'Look at the Sun', go: (a, i) => { const s = bodyAltAz('pluto', 'sun', 15, 5, a.engine.clock.ms); a.go({ mode: 'surface', site: { kind: 'body', body: 'pluto', lat: 15, lon: 5 }, az: s.az, alt: Math.max(12, s.alt), fov: 70 }, i); } },
    { id: 'space', label: 'Pluto and Charon from space', go: (a, i) => a.go(orbitView('pluto', 0.00028, 40, 20, { lockSun: true }), i) },
  ],
  controls: (app) => [
    { type: 'slider', id: 'hours', label: 'Turn Pluto (one day is 6.4 of ours)', min: -12, max: 12, step: 0.05, ...relativeHours(app, 153.3) },
    { type: 'readout', id: 'sun', label: 'The Sun from here', value: () => { const d = len(position('pluto', app.engine.clock.ms)); const x = 10 ** (0.4 * (-12.7 - sunMagFrom(d))); return `${formatDistance(d)} away, ${Math.round(x / 10) * 10} times brighter than our full Moon`; } },
    { type: 'toggle', id: 'names', label: 'Constellation figures', get: () => app.engine.options.constellations, set: (v) => app.options({ constellations: v, constellationNames: v }) },
  ],
};

let exo = 'proxima';
const spots = new Map<string, { lat: number; lon: number }>();
/** Somewhere on the planet with its own sun just set and ours well up. */
export function duskSpot(id: string, ms: number): { lat: number; lon: number } {
  const known = spots.get(id);
  if (known) return known;
  let best = { lat: 15, lon: 100 };
  let score = Infinity;
  for (let lat = -60; lat <= 60; lat += 10) for (let lon = -180; lon < 180; lon += 6) {
    const site = siteState({ kind: 'exo', system: id, lat, lon }, ms);
    const host = exoSunAlt(id, { lat, lon }, ms);
    const home = altAz(site, scale(site.eye, -1)).alt;
    // Want night by a little, and our Sun near 35 degrees up.
    const cost = Math.abs(home - 35) + (host > -19 ? 200 : 0) + Math.abs(host + 24) * 0.5;
    if (cost < score) { score = cost; best = { lat, lon }; }
  }
  spots.set(id, best);
  return best;
}
export const skyExoplanet: SceneDef = {
  id: 'sky-exoplanet', q: 11, title: 'The sky from another star', question: 'How would the sky look from a planet orbiting a different star?',
  answer: [
    'Now the constellations finally change. They were never real groupings, just stars at very different distances that happen to line up from here. Go a few light-years and the near stars slide out of place; go a few hundred and nothing is recognisable.',
    'The blue figures join the same stars as they do at home. Find the label “Sun”: from the nearest stars it is an ordinary bright star. By about 70 light-years it is too faint to see at all.',
  ],
  setup(app) {
    exo = 'proxima';
    app.options({ ...skyOptions, constellations: true });
    app.rate(0);
  },
  views: [
    { id: 'ground', label: 'From the surface', go: (a, i) => {
      a.time(a.today);
      a.go({ mode: 'surface', site: { kind: 'exo', system: exo, ...duskSpot(exo, a.today) }, az: 90, alt: 32, fov: 85 }, i);
      a.lookAtSun();
    } },
    { id: 'star', label: 'Face its sun', go: (a, i) => {
      const s = exoSystem(exo);
      const spot = s.locked ? { lat: 12, lon: 68 } : duskSpot(exo, a.today);
      if (!s.locked) { const t = firstTime(a.engine.clock.ms, 1200e3, 6 * DAY, (x) => { const h = exoSunAlt(exo, spot, x); return h > 8 && h < 16; }); if (t) a.time(t); }
      a.go({ mode: 'surface', site: { kind: 'exo', system: exo, ...spot }, az: 0, alt: 15, fov: 60 }, i);
      a.lookAtHost();
    } },
    { id: 'space', label: 'The system from space', go: (a, i) => {
      const s = exoSystem(exo);
      const R = Math.max(...s.planets.map((p) => p.aAu));
      a.go({ mode: 'orbit', target: { kind: 'point', name: s.stars[0]!.name, pos: exoOrigin(s), min: (s.stars[0]!.radius * 0.00465) * 2 }, yaw: 0.8, pitch: 0.4, dist: R * 2.4, fov: 50 }, i);
    } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'system', label: 'Stand on', options: EXO_SYSTEMS.map((s) => ({ value: s.id, label: s.name })), get: () => exo, set: (v) => { exo = v; app.refreshView(); } },
    { type: 'readout', id: 'about', label: 'About this place', value: () => exoSystem(exo).blurb },
    { type: 'readout', id: 'sun', label: 'Our Sun from here', value: () => { const m = apparentMag(4.83, exoSystem(exo).distPc); return m < 6.5 ? `magnitude ${m.toFixed(1)}: ${m < 1.5 ? 'one of the brightest stars' : m < 4 ? 'an ordinary star' : 'barely visible'}` : `magnitude ${m.toFixed(1)}: too faint to see`; } },
    { type: 'toggle', id: 'names', label: "Earth's constellation figures", get: () => app.engine.options.constellations, set: (v) => app.options({ constellations: v, constellationNames: v }) },
  ],
  labels: (_a, f) => (f.site ? [{ key: 'sun-home', text: 'Sun', kind: 'place', priority: 99, offset: 9, dir: [-f.eye[0], -f.eye[1], -f.eye[2]] }] : []),
};
function exoSunAlt(id: string, spot: { lat: number; lon: number }, ms: number): number {
  const s = exoSystem(id);
  return altAz(siteState({ kind: 'exo', system: id, ...spot }, ms), scale(exoPlanetOffset(s, s.home, ms), -1)).alt;
}
