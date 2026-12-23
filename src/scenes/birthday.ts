import { ageIn, dayText, EARLIEST, EARTH_KMS, evening, moonName, moonUp, nextBirthday, noonOn, planetsUp, PLANET_YEARS, SUN_KMS, travelled, weekday, whereToLook, YEAR } from '../core/birthday';
import { starsAtLightAge, type LightMatch } from '../core/motion';
import { starPos } from '../core/stars';
import { raDecToWorld } from '../core/frames';
import { skyView } from '../core/view';
import { norm, sub } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Label } from '../render/labels';
import { skyCircle } from '../render/lines';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const DAY = 864e5;
/** Kept in this page only, and forgotten when it closes. */
let day = '';
let planet = PLANET_YEARS[2]!;
let star: { exact: boolean; stars: LightMatch[] } | null = null;

const noon = (app: App) => noonOn(day, app.location.lon, app.today)!;
const days = (app: App) => Math.max(0, (app.today - noon(app)) / DAY);
const night = (app: App) => evening(noon(app), app.location.lat, app.location.lon);
const list = (w: string[]) => (w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w.at(-1)}`);
const written = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const big = (km: number) => (km >= 1e12 ? `${Number((km / 1e12).toPrecision(2))} trillion km` : km >= 1e9 ? `${Number((km / 1e9).toPrecision(2))} billion km` : `${Number((km / 1e6).toPrecision(2)).toLocaleString('en-US')} million km`);
/** Too young for any star but the Sun: the nearest is 4.2 light-years off, and the nearest you can see by eye 4.4. */
const young = (app: App) => days(app) / YEAR < 4.3;
function find(app: App): void { star = young(app) ? null : starsAtLightAge(app.engine.catalog, app.engine.meta.named, days(app) / YEAR); }
function pick(app: App, v: string): void {
  if (noonOn(v, app.location.lon, app.today) === null) { app.toast(`Choose a day from ${written(Date.parse(EARLIEST))} until today.`); return; }
  day = v;
  find(app);
  app.refreshView();
}

export const birthday: SceneDef = {
  id: 'birthday', q: null, title: 'Your birthday sky', question: 'What was the sky doing on the day you were born?',
  answer: [
    'Choose a date and see. This is the real sky over your city, on that evening, as soon as it was dark: the Moon as it was, the planets where they stood.',
    'You have come a long way since. Earth carries you round the Sun at about 30 km every second, and the Sun carries us all round the galaxy nearly eight times faster than that.',
    'Somewhere up there is a star whose light set out at about the time you were born, and is reaching your eyes tonight. It changes as you grow older, since next year’s light has to come from a little farther away.',
    'The date you choose stays in this page. It is not saved or sent anywhere, and it is forgotten when you close the page.',
  ],
  linkNote: 'Link copied. It contains the date you chose.',
  setup(app) {
    // Somewhere to start: twenty-five years ago today.
    day = dayText(app.today - 25 * YEAR * DAY);
    planet = PLANET_YEARS[2]!;
    find(app);
    app.options({ orbits: false, starNames: true, constellations: true, constellationNames: true, deepSky: false, only: ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'earth'] });
    app.rate(0);
    app.engine.lines.set('birth-star', { space: 'sky', color: '#f0c15a', width: 2.5, alpha: 1, pts: (f) => (app.viewId === 'star' && star ? skyCircle(norm(starPos(app.engine.catalog, star.stars[0]!.star.index)), 14 * f.radPerPx * 57.3, 48) : []) });
  },
  views: [
    { id: 'night', label: 'That evening', go: (a, i) => {
      a.time(night(a));
      a.rate(0);
      a.options({ orbits: false, bodyNames: true, constellations: true, constellationNames: true, starNames: true });
      const { lat, lon } = a.location;
      a.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat, lon }, ...whereToLook(night(a), lat, lon), fov: 85 }, i);
    } },
    { id: 'star', label: 'Your birthday star', go: (a, i) => {
      a.time(a.today);
      a.rate(0);
      a.options({ orbits: false, bodyNames: false, constellations: true, constellationNames: true, starNames: false, ground: false, atmosphere: false });
      a.go(skyView(a.today, star ? norm(starPos(a.engine.catalog, star.stars[0]!.star.index)) : [-1, 0, 0], raDecToWorld(0, 90), 55), i);
      if (!star) a.toast('No star is near enough yet. The closest one you can see by eye is 4.4 light-years away.');
    } },
    { id: 'planets', label: 'Where the planets were', go: (a, i) => {
      a.time(noon(a));
      a.rate(0);
      a.options({ orbits: true, bodyNames: true, constellations: false, constellationNames: false, starNames: false });
      a.go({ mode: 'orbit', target: { kind: 'body', id: 'sun' }, dist: 5.2 * (a.engine.width < a.engine.height ? 1.6 : 1), yaw: -1.2, pitch: 0.95, fov: 50 }, i);
    } },
  ],
  controls: (app) => [
    { type: 'date', id: 'day', label: 'The day', min: EARLIEST, max: dayText(app.today), get: () => day, set: (v) => pick(app, v) },
    { type: 'readout', id: 'week', label: 'It was a', value: () => `${weekday(day)}, ${Math.floor(days(app)).toLocaleString('en-US')} days ago` },
    { type: 'readout', id: 'moon', label: 'The Moon', value: () => `${moonName(night(app))}${moonUp(night(app), app.location.lat, app.location.lon) ? ', up in the sky as it got dark' : ', below the horizon as it got dark'}` },
    { type: 'readout', id: 'up', label: `Planets up over ${app.location.name}`, value: () => { const p = planetsUp(night(app), app.location.lat, app.location.lon).map((id) => BODY[id].name); return p.length ? `${list(p)}, as it got dark` : 'None of the bright ones, as it got dark'; } },
    { type: 'readout', id: 'star', label: 'Your birthday star tonight', value: () => {
      if (!star) return 'None yet. The nearest you can see by eye is 4.4 light-years away, so the first comes at four and a half';
      const m = star.stars[0]!, ly = `${m.ly < 100 ? m.ly.toFixed(1) : m.ly.toFixed(0)} light-years away`;
      return star.exact ? `${m.star.name}, ${ly}. The light you see left it at about the time you were born` : `The nearest match is ${m.star.name}, ${ly}`;
    } },
    { type: 'readout', id: 'far', label: 'How far you have come', value: () => `${big(travelled(days(app), EARTH_KMS))} round the Sun, and ${big(travelled(days(app), SUN_KMS))} round the galaxy` },
    { type: 'choice', id: 'planet', label: 'Your age on', options: PLANET_YEARS.map((p) => ({ value: p.id, label: p.name })), get: () => planet.id, set: (v) => { planet = PLANET_YEARS.find((p) => p.id === v)!; } },
    { type: 'readout', id: 'age', label: 'In its years', value: () => { const n = nextBirthday(noon(app), app.today, planet.days); return `${ageIn(days(app), planet.days).toFixed(1)}. Your next birthday there, number ${n.age.toLocaleString('en-US')}, is on ${written(n.ms)}`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The Moon and planets are worked out for that date, to better than you could tell by eye. Clouds are not. Distances to stars are uncertain by a few per cent, so your star’s light may be a year or two off' },
  ],
  labels: (app, f): Label[] => {
    if (app.viewId !== 'star' || !star || app.engine.travelling) return [];
    const m = star.stars[0]!;
    return [{ key: 'birth-star', text: `${m.star.name}: this light is about as old as you`, dir: sub(starPos(app.engine.catalog, m.star.index), f.eyePc), kind: 'place', priority: 99, offset: 20 }];
  },
};
