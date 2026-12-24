import { spin } from '../core/ephemeris';
import { lastNewMoon, moonPhase } from '../core/motion';
import { surfaceNormal } from '../core/observer';
import { nextMoonPhase } from '../core/search';
import { BOTH, pull, seaHeight, stretch, tideDay, type Puller, type TideDay } from '../core/tides';
import { kmToAu } from '../core/units';
import { addScaled, cross, len, norm, scale, sub, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Frame } from '../render/frame';
import type { Label } from '../render/labels';
import { arrow, circle } from '../render/lines';
import type { App } from '../ui/app';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const UP: Vec3 = [0, 1, 0];
const R = kmToAu(BODY.earth.radiusKm);
/** Drawn height of one metre of tide, in Earth radii, and the resting level it is drawn from. */
const TALL = 0.42;
const REST = 1.22;
const EXAGGERATION = Math.round((TALL * BODY.earth.radiusKm * 1000) / 1e5) / 10;
const COLORS = { moon: '#cfd6e6', sun: '#f0c15a' } as const;
let on: Record<Puller, boolean> = { moon: true, sun: true };
const pullers = () => BOTH.filter((p) => on[p]);
const globe = (ms: number) => spin('earth', ms);

let memo: { key: string; day: TideDay } | null = null;
/** Tides at the chosen city. Recomputed only when the half-hour, place or pullers change. */
function today(app: App): TideDay {
  const ms = Math.floor(app.engine.clock.ms / 1800000) * 1800000;
  const { lat, lon } = app.location;
  const key = `${ms},${lat},${lon},${pullers()}`;
  if (memo?.key !== key) memo = { key, day: tideDay(ms, globe, lat, lon, pullers()) };
  return memo.day;
}
const cm = (m: number) => `${Math.round(Math.abs(m) * 100)} cm`;

export const tides: SceneDef = {
  id: 'tides', q: null, title: 'The tides', question: 'Why does the sea rise and fall twice a day?',
  answer: [
    'The Moon pulls hardest on the side of Earth nearest to it and least on the far side. That difference, the tidal force, stretches the sea into two bulges, one facing the Moon and one facing away. Earth turns beneath them, so most coasts pass through two high tides a day.',
    'The Sun does the same, a little under half as strongly. At new and full moon the two line up and make big spring tides. At the quarters they work against each other and make small neap tides. Because the Moon moves on as Earth turns, high tide comes about 50 minutes later each day.',
    'This is a planet covered in deep water with no land in the way. The real sea is shallow and boxed in by coasts, so it sloshes instead: the Bay of Fundy in Canada can rise 16 metres while the Mediterranean hardly moves, and high tide can come hours away from when the Moon is overhead. Use a local tide table, not this, to plan a day at the beach.',
  ],
  setup(app) {
    on = { moon: true, sun: true };
    app.time(lastNewMoon(app.today) + 4 * DAY);
    app.rate(3600);
    app.options({ orbits: false, only: ['sun', 'earth', 'moon'], enlarge: 1, limitMag: 5 });
    const e = app.engine;
    const earth = (f: Frame) => f.pos.get('earth')!;
    const near = (id: string, pts: (f: Frame) => Vec3[]) => (f: Frame) => (app.viewId === id && f.view.mode === 'orbit' ? pts(f) : []);
    const round = (g: (d: Vec3, f: Frame) => Vec3) => (f: Frame) => circle([0, 0, 0], UP, 1, { n: 160 }).map((d) => g(d, f));
    e.lines.set('rest', { space: 'world', color: '#6f9bff', alpha: 0.45, width: 1.5, dashes: 60, pts: near('sea', round((d, f) => addScaled(earth(f), d, R * REST))) });
    e.lines.set('sea', { space: 'world', color: '#59b4ff', alpha: 1, width: 5, pts: near('sea', round((d, f) => addScaled(earth(f), d, R * (REST + TALL * seaHeight(d, f.ms, pullers()))))) });
    e.lines.set('city', { space: 'world', color: '#ff7d5c', alpha: 1, width: 3.5, pts: near('sea', (f) => {
      const up = surfaceNormal(globe(f.ms), app.location.lat, app.location.lon);
      return [addScaled(earth(f), up, R), addScaled(earth(f), up, R * 1.12)];
    }) });
    for (let k = 0; k < 16; k++) e.lines.set(`pull${k}`, { space: 'world', color: '#59b4ff', alpha: 0.95, width: 2.5, pts: near('pull', (f) => {
      const a = (k / 16) * 2 * Math.PI;
      const d: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      const s = scale(stretch(d, f.ms, pullers()), 0.7 * R);
      if (len(s) < R * 0.02) return [];
      const from = addScaled(earth(f), d, R * 1.35);
      return arrow(from, addScaled(from, norm(s), len(s)), UP, Math.min(R * 0.1, len(s) * 0.5));
    }) });
    for (const id of BOTH) e.lines.set(`to-${id}`, { space: 'world', color: COLORS[id], alpha: 0.9, width: 2.5, pts: (f) => {
      if (app.viewId === 'far' || f.view.mode !== 'orbit' || !on[id]) return [];
      const { dir } = pull(id, f.ms);
      return arrow(addScaled(earth(f), dir, R * 1.72), addScaled(earth(f), dir, R * 1.97), norm(cross(dir, cross(UP, dir))), R * 0.1);
    } });
  },
  views: [
    { id: 'sea', label: 'The two bulges', go: (a, i) => { a.options({ orbits: false }); a.go(orbitView('earth', kmToAu(37500), -90, 88, { lockSun: true }), i); } },
    { id: 'pull', label: 'The stretch', go: (a, i) => { a.options({ orbits: false }); a.go(orbitView('earth', kmToAu(37500), -90, 88, { lockSun: true }), i); } },
    { id: 'far', label: 'How far the Moon is', go: (a, i) => { a.options({ orbits: true }); a.go(orbitView('earth', kmToAu(1.05e6), -90, 60, { lockSun: true }), i); } },
  ],
  controls: (app) => {
    const now = () => app.engine.clock.ms;
    const to = (deg: number) => () => { const start = lastNewMoon(now()) + 60000; app.time(deg ? nextMoonPhase(start, deg) : start); };
    const toggle = (id: Puller, label: string) => ({ type: 'toggle' as const, id, label, get: () => on[id], set: (v: boolean) => { on[id] = v; } });
    return [
      { type: 'readout', id: 'scale', label: 'Drawing', value: () => (app.viewId === 'sea' ? `Tides are drawn ${EXAGGERATION} million times too tall` : app.viewId === 'far' ? 'Everything is to scale' : 'Arrows compare strengths only') },
      { type: 'slider', id: 'age', label: 'Days since new moon', min: 0, max: 29.5, step: 0.05, get: () => (now() - lastNewMoon(now())) / DAY,
        set: (v) => { app.time(lastNewMoon(now()) + Math.max(0.01, v) * DAY); app.rate(0); }, format: (v) => v.toFixed(1) },
      { type: 'buttons', id: 'jump', label: '', actions: [{ id: 'spring', label: 'Spring tide', run: to(180) }, { id: 'neap', label: 'Neap tide', run: to(90) }] },
      toggle('moon', 'The Moon’s pull'), toggle('sun', 'The Sun’s pull'),
      { type: 'readout', id: 'phase', label: 'Moon', value: () => moonPhase(now()).name },
      { type: 'readout', id: 'here', label: `${app.location.name}, if the sea were everywhere`, value: () => {
        const up = (ms: number) => seaHeight(surfaceNormal(globe(ms), app.location.lat, app.location.lon), ms, pullers());
        if (!pullers().length) return 'no tide at all';
        return `${cm(up(now()))} ${up(now()) >= 0 ? 'above' : 'below'} average and ${up(now() + 60000) > up(now()) ? 'rising' : 'falling'}`;
      } },
      { type: 'readout', id: 'range', label: 'Lowest to highest over the next day', value: () => cm(today(app).range) },
    ];
  },
  labels: (app, f) => {
    if (app.viewId === 'far' || f.view.mode !== 'orbit') return [];
    const e = f.pos.get('earth')!;
    const at = (d: Vec3, r: number) => sub(addScaled(e, d, R * r), f.eye);
    const out: Label[] = pullers().map((id) => ({ key: `to-${id}`, text: id === 'moon' ? 'to the Moon' : 'to the Sun', dir: at(pull(id, f.ms).dir, 1.85), kind: 'place', priority: id === 'moon' ? 97 : 96, offset: 12 }));
    if (app.viewId === 'sea') out.push({ key: 'city', text: app.location.name, dir: at(surfaceNormal(globe(f.ms), app.location.lat, app.location.lon), 1.12), kind: 'body', priority: 98, offset: 6 });
    return out;
  },
};
