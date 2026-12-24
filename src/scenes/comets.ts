import { COMET, cometDays, cometOrbit, cometPath, COMETS, cometState, cometYears, kmPerSecond, perihelion, type Comet } from '../core/comets';
import { atLocalSolarHour, sunAltitude } from '../core/search';
import { formatDistance, kmToAu } from '../core/units';
import { addScaled, dist, len, norm, scale, sub, type Vec3 } from '../core/vec';
import { siteState, type TargetRef } from '../core/view';
import { altAz } from '../core/observer';
import { arrow } from '../render/lines';
import type { App } from '../ui/app';
import { home } from './sky';
import { orbitView } from './solar';
import type { SceneDef } from './types';

const DAY = 86400000;
const SUN: TargetRef = { kind: 'body', id: 'sun' };
const SPAN = 150;
let comet: Comet = COMET('halley-1986');
const now = (app: App) => app.engine.clock.ms;
const where = (app: App): Vec3 => cometState(comet, now(app)).r;
const target = (app: App): TargetRef => ({ kind: 'point', name: comet.name, pos: where(app), min: kmToAu(60000), note: comet.blurb });
const chasing = (app: App) => app.viewId === 'close';

/** The best evening or morning near closest approach: comet well up, Sun well down. */
function bestNight(app: App): { ms: number; az: number; alt: number } {
  const { lat, lon } = app.location;
  const key = `${comet.id},${lat},${lon}`;
  if (memo?.key === key) return memo.best;
  let best = { ms: perihelion(comet), az: 180, alt: 20 };
  let score = -Infinity;
  for (let d = -60; d <= 75; d += 1) for (let h = 0; h < 24; h += 0.5) {
    const ms = atLocalSolarHour(perihelion(comet) + d * DAY, lon, h);
    if (sunAltitude('earth', lat, lon, ms) > -14) continue;
    const s = siteState({ kind: 'body', body: 'earth', lat, lon }, ms);
    const { r } = cometState(comet, ms);
    const to = sub(r, s.eye);
    const p = altAz(s, to);
    if (p.alt < 7) continue;
    // Close to the Sun and close to us is brightest; a few degrees of height are worth having too.
    const v = -4 * Math.log10(len(r)) - 2 * Math.log10(len(to)) + Math.min(p.alt, 30) * 0.02;
    if (v > score) { score = v; best = { ms, ...p }; }
  }
  memo = { key, best };
  return best;
}
let memo: { key: string; best: ReturnType<typeof bestNight> } | null = null;

const plain = (y: number) => (y > 100 ? `about ${Number(y.toPrecision(2)).toLocaleString('en-US')} years` : `${y.toFixed(y < 10 ? 1 : 0)} years`);

export const comets: SceneDef = {
  id: 'comets', q: null, title: 'Comets', question: 'Which way does a comet’s tail point?',
  answer: [
    'Away from the Sun, not back along its path. On the way in, the tail streams behind. On the way out, the comet travels tail first.',
    'A comet is a dirty lump of ice a few kilometres across. For most of its long orbit it is frozen and dark. Near the Sun its ice turns to gas, which carries off dust, and it grows two tails. The blue one, the ion tail, is gas, swept straight out by the solar wind. The yellow one is dust, pushed gently by sunlight itself. Each grain drifts out onto a slower orbit of its own and falls behind, so the dust tail bends.',
    'The orbits are real, from NASA’s Jet Propulsion Laboratory. The dust is worked out grain by grain with real gravity and sunlight. How bright and how long the tails are varies from day to day in ways nobody can predict, so here they are only typical.',
  ],
  setup(app) {
    comet = COMET('halley-1986');
    const e = app.engine;
    e.comets.comet = comet;
    e.comets.gas = e.comets.dust = true;
    app.time(perihelion(comet) + 28 * DAY);
    app.rate((DAY / 1000) * 2);
    e.lines.set('path', { space: 'world', color: '#8fd6c0', alpha: 0.6, width: 1.8, pts: () => cometPath(comet, 500, app.viewId === 'orbit' ? Infinity : 12) });
    e.lines.set('going', { space: 'world', color: '#ff7d5c', alpha: 0.95, width: 2.5, pts: (f) => {
      if (!chasing(app)) return [];
      const { r, v } = cometState(comet, f.ms);
      const d = norm(v);
      return arrow(addScaled(r, d, 0.05), addScaled(r, d, 0.2), norm(sub(f.eye, r)), 0.03);
    } });
    e.lines.set('sunward', { space: 'world', color: '#f0c15a', alpha: 0.95, width: 2.5, pts: (f) => {
      if (!chasing(app)) return [];
      const { r } = cometState(comet, f.ms);
      const d = scale(norm(r), -1);
      return arrow(addScaled(r, d, 0.05), addScaled(r, d, 0.2), norm(sub(f.eye, r)), 0.03);
    } });
  },
  views: [
    { id: 'pass', label: 'Rounding the Sun', go: (a, i) => { a.options({ orbits: true, enlarge: 1 }); a.go({ mode: 'orbit', target: SUN, dist: 6.2, yaw: 1.1, pitch: 0.75, fov: 50 }, i); } },
    { id: 'close', label: 'Beside the comet', go: (a, i) => {
      a.options({ orbits: false, enlarge: 1 });
      // Side on, so the tails are seen at full length.
      const o = cometOrbit(comet);
      const n = norm([o.P[1] * o.Q[2] - o.P[2] * o.Q[1], o.P[2] * o.Q[0] - o.P[0] * o.Q[2], o.P[0] * o.Q[1] - o.P[1] * o.Q[0]]);
      a.go({ mode: 'orbit', target: target(a), dist: 1.5, yaw: Math.atan2(-n[2], n[0]), pitch: Math.asin(n[1]) * 0.92, fov: 50 }, i);
    } },
    { id: 'orbit', label: 'The whole orbit', go: (a, i) => {
      a.options({ orbits: true, enlarge: 1 });
      const o = cometOrbit(comet);
      const far = Math.min(o.a, 60);
      a.go({ ...orbitView('sun', far * 3.1, 0, 40), target: { kind: 'point', name: 'Middle of the orbit', pos: scale(o.P, -far * o.e), min: 0.1 }, yaw: Math.atan2(-o.P[2], o.P[0]) + Math.PI / 2 }, i);
    } },
    { id: 'sky', label: 'From the ground', go: (a, i) => {
      const n = bestNight(a);
      a.time(n.ms);
      a.rate(0);
      a.options({ orbits: false, enlarge: 1, constellations: true, constellationNames: true, starNames: true });
      a.go(home(a, n.az, n.alt + 6, 48), i);
    } },
  ],
  controls: (app) => {
    const c = app.engine.comets;
    return [
      { type: 'choice', id: 'comet', label: 'Comet', options: COMETS.map((x) => ({ value: x.id, label: x.label })), get: () => comet.id, set: (v) => {
        comet = c.comet = COMET(v);
        app.time(perihelion(comet) + 28 * DAY);
        app.refreshView();
      } },
      { type: 'slider', id: 'days', label: 'Days from closest to the Sun', min: -SPAN, max: SPAN, step: 0.5, get: () => cometDays(comet, now(app)), set: (v) => { app.time(perihelion(comet) + v * DAY); app.rate(0); },
        format: (v) => (Math.abs(v) > SPAN ? `${plain(Math.abs(v) / 365.25)} ${v < 0 ? 'before' : 'after'}` : `${Math.round(v)}`) },
      { type: 'toggle', id: 'gas', label: 'Gas tail (blue)', get: () => c.gas, set: (v) => { c.gas = v; } },
      { type: 'toggle', id: 'dust', label: 'Dust tail (yellow)', get: () => c.dust, set: (v) => { c.dust = v; } },
      { type: 'readout', id: 'sun', label: 'From the Sun', value: () => formatDistance(len(where(app))) },
      { type: 'readout', id: 'speed', label: 'Speed', value: () => `${kmPerSecond(cometState(comet, now(app)).v).toFixed(1)} km a second` },
      { type: 'readout', id: 'earth', label: 'From Earth', value: () => formatDistance(dist(where(app), app.engine.positionOf({ kind: 'body', id: 'earth' }))) },
      { type: 'readout', id: 'period', label: 'Once round takes', value: () => plain(cometYears(comet)) },
    ];
  },
  tick(app) {
    const v = app.engine.view;
    if (chasing(app) && v.mode === 'orbit' && v.target.kind === 'point' && v.target.name === comet.name) v.target.pos = where(app);
  },
  labels: (app, f) => {
    const { r, v } = cometState(comet, f.ms);
    const dir = sub(r, f.eye);
    const up = f.site?.state.up;
    if (up && dir[0] * up[0] + dir[1] * up[1] + dir[2] * up[2] < 0) return [];
    const out = [{ key: 'comet', text: comet.name, dir, kind: 'body' as const, priority: 97, offset: 12 }];
    if (chasing(app)) out.push(
      { key: 'to-sun', text: 'to the Sun', dir: sub(addScaled(r, norm(r), -0.21), f.eye), kind: 'body', priority: 98, offset: 4 },
      { key: 'going', text: 'going this way', dir: sub(addScaled(r, norm(v), 0.21), f.eye), kind: 'body', priority: 98, offset: 4 },
    );
    return out;
  },
};
