import { spin } from '../core/ephemeris';
import { EARTH_KM, equatorAxes, nextPass, periodMs, satellite, satPosition, SAT_EPOCH, sight, under, type Pass } from '../core/satellites';
import { kmToAu } from '../core/units';
import { add, dot, len, scale, sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import { home } from './sky';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const CRAFT = [{ name: 'ISS (ZARYA)', label: 'International Space Station', short: 'Space Station' }, { name: 'CSS (TIANHE)', label: 'Tiangong, China’s space station', short: 'Tiangong' }, { name: 'HST', label: 'Hubble Space Telescope', short: 'Hubble' }];
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const wind = (az: number) => WINDS[Math.round(az / 45) % 8]!;
const GEO_KM = 42164;

let craft = CRAFT[0]!;
let follow = true;
let pass: Pass | null = null;
let found = '';
/** Where the camera was last pointed by us, to notice when the viewer takes over. */
let aimed: { az: number; alt: number } | null = null;

const place = (app: App) => `${craft.name}/${app.location.lat}/${app.location.lon}`;
function find(app: App, from: number): void {
  pass = nextPass(satellite(craft.name), app.location.lat, app.location.lon, from);
  found = place(app);
  const e = app.engine;
  for (const [key, color, bright] of [['pass-lit', '#f0c15a', true], ['pass-dark', '#6f86b8', false]] as const) {
    const pts: Vec3[] = [];
    if (pass) for (let t = pass.rise; t <= pass.set; t += 5000) {
      const v = sight(satellite(craft.name), app.location.lat, app.location.lon, t);
      // Let the two parts meet.
      if ((v.lit > 0.5) === bright || (!bright && pts.length === 0 && t + 5000 <= pass.set && sight(satellite(craft.name), app.location.lat, app.location.lon, t + 5000).lit <= 0.5)) pts.push(v.dir);
    }
    if (pts.length > 1) e.lines.set(key, { space: 'sky', color, alpha: bright ? 0.55 : 0.7, width: 1.5, dashes: bright ? 0 : 40, pts: () => (app.viewId === 'pass' ? pts : []) });
    else e.lines.remove(key);
  }
}
const localTime = (app: App, ms: number) => {
  // Clock time by the Sun: near enough to say "evening" or "before dawn" without a time zone table.
  const h = ((((ms / 3600e3 + app.location.lon / 15) % 24) + 24) % 24);
  return h > 12 ? 'after dusk' : 'before dawn';
};
const when = (ms: number) => new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const earthNow = (app: App) => { const s = spin('earth', app.engine.clock.ms); return { s, p: satPosition(satellite(craft.name), app.engine.clock.ms, equatorAxes(s.pole)) }; };
const num = (x: number) => Number(x.toPrecision(3)).toLocaleString('en-US');

export const satellites: SceneDef = {
  id: 'satellites', q: null, title: 'Satellites', question: 'What are the moving lights that don’t blink?',
  answer: [
    'Satellites. A steady point that glides across the sky in a few minutes is a spacecraft or an old rocket stage, a few hundred kilometres up. If it blinks or has coloured lights, it is an aeroplane.',
    'They have no lamps you could see. They shine because they are high enough to be in sunlight while the ground below is dark, which is why the best times are the hours after dusk and before dawn. When one fades out in the middle of the sky, it has just flown into Earth’s shadow.',
    'The Space Station circles Earth in an hour and a half, and yet it barely leaves the ground: if Earth were a basketball, it would be less than a centimetre above it. The satellites that carry TV sit a hundred times higher, where one turn takes a day, so they hang over one spot.',
    'Shown here are about 150 of the brightest satellites, out of many thousands, on their real orbits. From space their dots are drawn far too big. How bright each one looks is a rough guess.',
  ],
  setup(app) {
    craft = CRAFT[0]!;
    follow = true;
    aimed = null;
    app.engine.satellites.visible = true;
    app.engine.satellites.far = false;
    app.engine.satellites.chosen = craft.name;
    app.options({ orbits: false, bodyNames: false, starNames: false });
    find(app, app.today);
    const e = app.engine;
    const world = (km: Vec3) => add(e.positionOf({ kind: 'body', id: 'earth' }), scale(km, kmToAu(1)));
    e.lines.set('sat-orbit', { space: 'world', color: '#f0c15a', alpha: 0.8, width: 2, pts: () => {
      if (app.viewId === 'pass') return [];
      const s = satellite(craft.name);
      const axes = equatorAxes(spin('earth', e.clock.ms).pole);
      return Array.from({ length: 129 }, (_, i) => world(satPosition(s, e.clock.ms + (i / 128) * periodMs(s), axes)));
    } });
    e.lines.set('sat-geo', { space: 'world', color: '#e79be0', alpha: 0.35, width: 1.5, pts: () => (app.viewId === 'high' ? circle(world([0, 0, 0]), spin('earth', e.clock.ms).pole, kmToAu(GEO_KM)) : []) });
  },
  views: [
    { id: 'pass', label: 'Watch it pass over', go: (a, i) => {
      a.engine.satellites.far = false;
      a.options({ constellations: true, constellationNames: true, ground: true, atmosphere: true, limitMag: 6.5, deepSky: true });
      if (found !== place(a)) find(a, a.today);
      aimed = null;
      if (!pass) { a.toast(`${craft.short} cannot be seen from ${a.location.name} in the next 12 days. Try another city or spacecraft.`); a.go(home(a, 180, 30), i); return; }
      a.time(pass.start - 8000);
      a.rate(8);
      a.go(home(a, pass.from, 24, 75), i);
    } },
    { id: 'space', label: 'From space', go: (a, i) => {
      a.engine.satellites.far = false;
      a.options({ constellations: false, constellationNames: false, limitMag: 4, deepSky: false });
      a.rate(120);
      a.go(orbitView('earth', kmToAu(30000), 60, 22, { lockSun: true }), i);
    } },
    { id: 'high', label: 'The high ones', go: (a, i) => {
      a.engine.satellites.far = true;
      a.options({ constellations: false, constellationNames: false, limitMag: 4, deepSky: false });
      a.rate(1800);
      a.go(orbitView('earth', kmToAu(135000), 50, 38, { lockSun: true }), i);
    } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'craft', label: 'Spacecraft', options: CRAFT.map((c) => ({ value: c.name, label: c.label })), get: () => craft.name, set: (v) => {
      craft = CRAFT.find((c) => c.name === v)!;
      app.engine.satellites.chosen = v;
      find(app, app.today);
      app.refreshView();
    } },
    { type: 'readout', id: 'next', label: 'Next good pass', value: () => (!pass ? `None from ${app.location.name} within 12 days`
      : `${when(pass.start)} UTC, ${localTime(app, pass.start)}. Look ${wind(pass.from)}. It climbs to ${Math.round(pass.top)}° and is lost ${pass.fades ? 'in Earth’s shadow' : 'low'} in the ${wind(pass.to)} ${Math.round((pass.end - pass.start) / 6000) / 10} minutes later`) },
    { type: 'buttons', id: 'jump', label: '', actions: [
      { id: 'again', label: 'Watch again', run: () => { follow = true; app.showView('pass'); } },
      { id: 'later', label: 'The pass after', run: () => { if (pass) find(app, pass.set + 60000); follow = true; app.showView('pass'); } },
    ] },
    { type: 'toggle', id: 'follow', label: 'Keep it in view', get: () => follow, set: (v) => { follow = v; aimed = null; } },
    { type: 'readout', id: 'now', label: 'Right now', value: () => {
      const { s, p } = earthNow(app);
      const u = under(p, s);
      const speed = (len(sub(satPosition(satellite(craft.name), app.engine.clock.ms + 1000, equatorAxes(s.pole)), p)));
      return `${num(len(p) - EARTH_KM)} km up, over ${Math.abs(u.lat).toFixed(0)}° ${u.lat < 0 ? 'S' : 'N'}, ${Math.abs(u.lon).toFixed(0)}° ${u.lon < 0 ? 'W' : 'E'}, going ${speed.toFixed(1)} km a second`;
    } },
    { type: 'readout', id: 'fresh', label: 'How far to trust this', value: () => {
      const days = Math.round(Math.abs(app.engine.clock.ms - SAT_EPOCH) / DAY);
      return days <= 5 ? 'Orbits measured within days of this date: good to a minute or so' : days <= 21 ? `Orbits measured ${days} days from this date: times may be off by several minutes` : `Orbits measured ${days} days from this date: the paths are right, but the times are only an example. For real times use a satellite site or app`;
    } },
  ],
  tick(app, f) {
    if (app.viewId === 'pass' && found !== place(app)) app.refreshView();
    const v = app.engine.view;
    if (app.viewId !== 'pass' || !follow || !f.site || v.mode !== 'surface') return;
    if (aimed && (Math.abs(aimed.az - v.az) > 1e-6 || Math.abs(aimed.alt - v.alt) > 1e-6)) {
      follow = false;
      aimed = null;
      app.refresh();
      return;
    }
    const s = sight(satellite(craft.name), app.location.lat, app.location.lon, f.ms);
    if (s.alt < 0) return;
    // Turn smoothly, and keep the horizon in shot while it is low.
    const k = 1 - Math.exp(-f.dt * 2.5);
    const turn = ((((s.az - v.az) % 360) + 540) % 360) - 180;
    v.az = (v.az + turn * k + 360) % 360;
    v.alt += (Math.max(22, Math.min(82, s.alt)) - v.alt) * k;
    aimed = { az: v.az, alt: v.alt };
  },
  labels: (app, f) => {
    const dir = sub(app.engine.satellites.where(f), f.eye);
    if (f.view.mode === 'surface') {
      if (!f.site) return [];
      const s = sight(satellite(craft.name), app.location.lat, app.location.lon, f.ms);
      return s.alt < 0 ? [] : [{ key: 'craft', text: s.lit < 0.3 ? `${craft.short}, in Earth’s shadow` : craft.short, dir, kind: 'place', priority: 99, offset: 12 }];
    }
    const earth = f.pos.get('earth')!;
    const centre = sub(earth, f.eye);
    const d = len(dir);
    // Not when Earth is in the way.
    const along = dot(dir, centre) / d;
    const miss = Math.sqrt(Math.max(0, len(centre) ** 2 - along ** 2));
    const hidden = along > 0 && d > along && miss < kmToAu(EARTH_KM);
    const out = hidden ? [] : [{ key: 'craft', text: craft.short, dir, kind: 'place' as const, priority: 99, offset: 10 }];
    if (app.viewId !== 'high') return out;
    const [X, Y] = equatorAxes(f.spin.get('earth')!.pole);
    // On the near side of each ring, a little to the left or right.
    const near = Math.atan2(-dot(centre, Y), -dot(centre, X));
    const spot = (km: number, a: number): Vec3 => sub(add(earth, scale(add(scale(X, Math.cos(near + a)), scale(Y, Math.sin(near + a))), kmToAu(km))), f.eye);
    return [...out,
      { key: 'geo', text: 'TV and weather satellites, 35,800 km up', dir: spot(GEO_KM, 0.25), kind: 'line', priority: 90, offset: 10 },
      { key: 'gps', text: 'GPS, 20,200 km up', dir: spot(26560, -0.7), kind: 'line', priority: 89, offset: 10 },
    ];
  },
};
