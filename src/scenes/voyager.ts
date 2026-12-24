import { position } from '../core/ephemeris';
import { along, boost, kmS, launched, pathPoints, PROBES, probe, probeState, type Flyby, type Probe } from '../core/probes';
import { formatDistance, formatLightTime, KM_PER_AU, kmToAu, LIGHT_AU_PER_DAY } from '../core/units';
import { add, addScaled, cross, dist, len, norm, scale, sub, type Vec3 } from '../core/vec';
import type { OrbitView } from '../core/view';
import { BODY } from '../data/bodies';
import { arrow, circle } from '../render/lines';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const PORTRAIT = Date.UTC(1990, 1, 14, 4);
const LAUNCH = Date.UTC(1977, 7, 22);
const YEAR = 365.25 * DAY;
const FLYBYS = PROBES.flatMap((p) => p.flybys.map((f) => ({ id: `${p.id}-${f.planet}`, p, f }))).sort((a, b) => a.f.ms - b.f.ms);
const FIRST = 'v2-jupiter';

let craft: Probe = probe('v1');
let meet = FLYBYS.find((x) => x.id === FIRST)!;
const paths = new Map<string, ReturnType<typeof pathPoints>>();
const pathOf = (p: Probe) => { let x = paths.get(p.id); if (!x) paths.set(p.id, (x = pathPoints(p))); return x; };
const ms = (app: App) => app.engine.clock.ms;
/** Half the time shown round a flyby: enough for the path to straighten out. */
const reach = (f: Flyby): number => Math.min(10 * DAY, Math.max(0.12 * DAY, (7 * f.closest) / len(along(f.path, f.ms).v) * DAY));
const year = (t: number) => new Date(t).getUTCFullYear();
const when = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** Look toward a point from exactly where another point is. */
function from(eye: Vec3, at: Vec3, target: OrbitView['target'], fov: number): OrbitView {
  const d = sub(eye, at);
  return { mode: 'orbit', target, dist: len(d), yaw: Math.atan2(-d[2], d[0]), pitch: Math.asin(d[1] / len(d)), fov };
}
function setFlyby(app: App): void {
  craft = meet.p;
  app.time(meet.f.ms - reach(meet.f));
  app.rate((reach(meet.f) / 1000) / 9);
}

export const voyager: SceneDef = {
  id: 'voyager', q: null, title: 'The way out', question: 'How far have we sent anything?',
  answer: [
    'Voyager 1 left Earth in 1977 and is the farthest thing people have ever made. A radio message, at the speed of light, takes about a day to reach it. Yet in all that time it has covered less than a thousandth of the way to the nearest star.',
    'No rocket was strong enough to throw it that hard. The Voyagers stole speed from planets: fly close behind a moving planet and it drags you along, and flings you off faster than you came. In the late 1970s the four giant planets happened to be spread out so that one craft could visit them all, a chance that comes about once in 175 years. Voyager 2 is still the only visitor Uranus and Neptune have ever had.',
    'Both Voyagers have left the heliosphere, the bubble of wind that blows from the Sun. They carry the Golden Record, with sounds from Earth, in case anyone finds them. In about 40,000 years Voyager 1 will drift within two light-years of another star.',
    'The paths are NASA’s own. After 2029 they are simply carried on in a straight line.',
  ],
  setup(app) {
    craft = probe('v1');
    meet = FLYBYS.find((x) => x.id === FIRST)!;
    const e = app.engine;
    const wide = () => app.viewId === 'now' || app.viewId === 'tour';
    for (const p of PROBES) {
      e.lines.set(`probe-${p.id}`, { space: 'world', color: p.color, alpha: 0.85, width: 2, pts: () => {
        if (!wide()) return [];
        const s = probeState(p, ms(app));
        return s ? [...pathOf(p).filter((k) => k.ms < ms(app)).map((k) => k.r), s.r] : [];
      } });
      // A ring of steady size marks where each one is.
      e.lines.set(`mark-${p.id}`, { space: 'world', color: '#ffffff', alpha: 1, width: 2, pts: (f) => {
        const s = probeState(p, f.ms);
        if (!s || app.viewId === 'back' || (app.viewId === 'flyby' && p !== meet.p)) return [];
        const d = sub(s.r, f.eye);
        return circle(s.r, norm(d), 4 * f.radPerPx * len(d), { n: 16 });
      } });
    }
    const near = (pts: (planet: Vec3) => Vec3[]) => () => (app.viewId === 'flyby' ? pts(position(meet.f.planet, ms(app))) : []);
    const span = (a: number, b: number, c: Vec3) => Array.from({ length: 121 }, (_, i) => add(c, along(meet.f.path, a + ((b - a) * i) / 120).r));
    e.lines.set('fly-past', { space: 'world', color: '#f0c15a', alpha: 0.95, width: 2.5, pts: near((c) => { const t = Math.min(Math.max(ms(app), meet.f.ms - 2 * reach(meet.f)), meet.f.ms + 2 * reach(meet.f)); return span(meet.f.ms - 2 * reach(meet.f), t + 1, c); }) });
    e.lines.set('fly-next', { space: 'world', color: '#f0c15a', alpha: 0.4, width: 1.5, dashes: 60, pts: near((c) => { const t = Math.min(Math.max(ms(app), meet.f.ms - 2 * reach(meet.f)), meet.f.ms + 2 * reach(meet.f)); return span(t, meet.f.ms + 2 * reach(meet.f) + 1, c); }) });
    e.lines.set('fly-planet', { space: 'world', color: '#ff7d5c', alpha: 0.95, width: 2.5, pts: (f) => {
      if (app.viewId !== 'flyby') return [];
      const { c, d, size } = planetArrow(app);
      return arrow(addScaled(c, d, size * 0.25), addScaled(c, d, size), norm(sub(f.eye, c)), size * 0.12);
    } });
  },
  views: [
    { id: 'now', label: 'Where they are now', go: (a, i) => {
      a.inset(null);
      a.options({ orbits: true, enlarge: 1, only: null, bodyNames: true, deepSky: false, limitMag: 4.5 });
      a.time(a.today);
      a.rate(0);
      a.go(orbitView('sun', 430, 160, 14), i);
    } },
    { id: 'tour', label: 'The journey', go: (a, i) => {
      a.inset(null);
      a.options({ orbits: true, enlarge: 300, only: null, bodyNames: true, deepSky: false, limitMag: 4.5 });
      a.time(LAUNCH);
      a.rate(60 * DAY / 1000);
      a.go(orbitView('sun', 72, 160, 48), i);
    } },
    { id: 'flyby', label: 'Stealing speed', go: (a, i) => {
      a.inset(null);
      a.options({ orbits: false, enlarge: 1, only: null, bodyNames: true, deepSky: false, limitMag: 5 });
      setFlyby(a);
      const { f } = meet;
      const k = along(f.path, f.ms);
      // Square on to the plane of the path, from the sunlit side if there is a choice.
      let n = norm(cross(k.r, k.v));
      const sun = scale(norm(position(f.planet, f.ms)), -1);
      if (n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2] < 0) n = scale(n, -1);
      const tilt = norm(addScaled(n, sun, 0.45));
      const d = Math.max(9 * f.closest, 9 * kmToAu(BODY[f.planet].radiusKm));
      a.go({ mode: 'orbit', target: { kind: 'body', id: f.planet }, dist: d, yaw: Math.atan2(-tilt[2], tilt[0]), pitch: Math.asin(tilt[1]), fov: 50 }, i);
    } },
    { id: 'back', label: 'Looking back', go: (a, i) => {
      craft = probe('v1');
      a.options({ orbits: false, enlarge: 1, only: ['sun', 'venus', 'earth', 'jupiter', 'saturn', 'uranus', 'neptune'], bodyNames: true, deepSky: false, limitMag: 5 });
      a.time(PORTRAIT);
      a.rate(0);
      const eye = probeState(craft, PORTRAIT)!.r;
      a.inset({ title: 'Earth, through its telescope (dot drawn bolder)', view: from(eye, position('earth', PORTRAIT), { kind: 'body', id: 'earth' }, 0.4), options: { bodyNames: true, limitMag: 9.5 } });
      a.go(from(eye, [0, 0, 0], { kind: 'body', id: 'sun' }, 70), i);
    } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'year', label: 'Year', min: 1972.2, max: 2030, step: 0.02, get: () => 1970 + ms(app) / YEAR, set: (v) => {
      app.rate(0);
      if (app.viewId !== 'now' && app.viewId !== 'tour') app.showView('now');
      app.time((v - 1970) * YEAR);
      app.rate(0);
    }, format: () => `${year(ms(app))}` },
    { type: 'choice', id: 'craft', label: 'Spacecraft', options: PROBES.map((p) => ({ value: p.id, label: p.name })), get: () => craft.id, set: (v) => { craft = probe(v); app.refresh(); } },
    { type: 'readout', id: 'far', label: 'From the Sun', value: () => { const s = probeState(craft, ms(app)); return s ? formatDistance(len(s.r)) : `Not launched until ${when(launched(craft))}`; } },
    { type: 'readout', id: 'signal', label: 'A radio message from Earth takes', value: () => {
      const s = probeState(craft, ms(app));
      if (!s) return '–';
      const au = dist(s.r, position('earth', ms(app)));
      return au > LIGHT_AU_PER_DAY * 0.5 ? `${((au / LIGHT_AU_PER_DAY) * 24).toFixed(1)} hours` : formatLightTime(au);
    } },
    { type: 'readout', id: 'speed', label: 'Speed', value: () => { const s = probeState(craft, ms(app)); return s ? `${kmS(s.v).toFixed(1)} km a second` : '–'; } },
    { type: 'choice', id: 'flyby', label: 'Stealing speed at', options: FLYBYS.map((x) => ({ value: x.id, label: `${BODY[x.f.planet].name}, ${x.p.name}, ${year(x.f.ms)}` })), get: () => meet.id, set: (v) => { meet = FLYBYS.find((x) => x.id === v)!; app.showView('flyby'); } },
    { type: 'readout', id: 'gain', label: 'What it did', value: () => {
      const { p, f } = meet;
      const [a, b] = boost(p, f);
      const change = b - a;
      const what = Math.abs(change) < 0.3 ? 'hardly changed its speed' : change > 0 ? 'came out faster' : 'came out slower: this pass was aimed for the view, not for speed';
      return `${p.name} came within ${Number((f.closest * KM_PER_AU).toPrecision(3)).toLocaleString('en-US')} km of the middle of ${BODY[f.planet].name} on ${when(f.ms)} and ${what}. ${a.toFixed(1)} km a second 20 days before, ${b.toFixed(1)} km a second 20 days after`;
    } },
  ],
  tick(app) {
    if (app.viewId === 'flyby' && ms(app) > meet.f.ms + reach(meet.f) && app.engine.clock.playing) { app.rate(0); app.refresh(); }
    if (app.viewId === 'tour' && ms(app) > Date.UTC(1990, 0, 1) && app.engine.clock.playing) { app.rate(0); app.refresh(); }
  },
  labels: (app, f) => {
    if (app.viewId === 'back') return [];
    const out = PROBES.flatMap((p) => {
      const s = probeState(p, f.ms);
      if (!s || (app.viewId === 'flyby' && p !== meet.p)) return [];
      return [{ key: `probe-${p.id}`, text: p.name, dir: sub(s.r, f.eye), kind: 'place' as const, priority: p === craft ? 99 : 96, offset: 10, onPick: () => { craft = p; app.refresh(); } }];
    });
    if (app.viewId !== 'flyby') return out;
    const { c, d, size } = planetArrow(app);
    return [...out, { key: 'planet-goes', text: `${BODY[meet.f.planet].name} is going this way`, dir: sub(addScaled(c, d, size * 0.62), f.eye), kind: 'body' as const, priority: 95, offset: -26 }];
  },
};
/** Which way the planet moves round the Sun, drawn long enough to clear it. */
function planetArrow(app: App): { c: Vec3; d: Vec3; size: number } {
  const { planet, closest } = meet.f;
  const c = position(planet, ms(app));
  const d = norm(sub(position(planet, ms(app) + DAY / 4), c));
  return { c, d, size: Math.max(3.4 * closest, 3.4 * BODY[planet].radiusKm / KM_PER_AU) };
}
