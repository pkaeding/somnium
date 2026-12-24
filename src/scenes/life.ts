import { evened, focusKm, LIFE_STARS, lifeAt, lifeStar, placeAtAge, stageLength, SUN_KM, widened, type LifeState } from '../core/life';
import { KM_PER_AU, kmToAu } from '../core/units';
import { add, len, sub, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import type { LifeBall, LifeShell } from '../render/life';
import type { Label } from '../render/labels';
import { circle } from '../render/lines';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

/** Far below the solar system, out of everyone's way. */
const AT: Vec3 = [0, -2500, 0];
const FOV = 30;
const HERE = 'The star';
const SUN_NOW = 4.57e9;
const EARTH_KM = BODY.earth.radiusKm;
const ORBITS = [['Mercury', 0.387, '#a9a29a'], ['Venus', 0.723, '#e0c48c'], ['Earth', 1, '#6f9bff'], ['Mars', 1.524, '#e0805a'], ['Jupiter', 5.203, '#d8b48c']] as const;
/** One unit of the evened-out row, km, and the gap between neighbours. */
const UNIT = 1e6;
const GAP = 5.2;
/** Seconds to play one stage. */
const PACE = 9;

let star = lifeStar('1');
let at = 0;
let logAge = 7;
let running = false;
let placed = '';

const now = (): LifeState => lifeAt(star, at);
const sunToday = () => placeAtAge(lifeStar('1'), SUN_NOW);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Clear width over height. On tall screens the engine already fits the view to the width. */
const room = ({ engine: { width, height } }: App) => (width < height ? 1 : Math.max(0.4, (width > 900 ? width - 600 : width) / height));
const siblingAt = (i: number): Vec3 => add(AT, [kmToAu((i - (LIFE_STARS.length - 1) / 2) * GAP * UNIT), 0, 0]);
const num = (x: number, d = 2) => Number(x.toPrecision(d)).toLocaleString('en-US', { maximumSignificantDigits: d });
const span = (y: number): string => (y >= 1e9 ? `${num(y / 1e9, 3)} billion years` : y >= 1e6 ? `${num(y / 1e6, 3)} million years` : y >= 1 ? `${num(y)} years` : `${num(y * 365.25)} days`);

/** What stands beside the star for scale: the Sun, or Earth once the star is small. */
function beside(l: LifeState): { look: 'sun' | 'earth'; km: number; x: number } | null {
  if (l.core !== 'star') return null;
  const suns = l.radiusKm / SUN_KM;
  const b = suns > 0.15 ? { look: 'sun' as const, km: SUN_KM } : { look: 'earth' as const, km: EARTH_KM };
  return { ...b, x: -(l.radiusKm * 1.35 + b.km) };
}
function closeUp(app: App) {
  const l = now();
  const f = focusKm(star, at);
  const b = beside(l);
  // Make room for the Sun only while it is a fair match; let it slide out of shot as the star shrinks away.
  const left = b ? -b.x + b.km * (b.look === 'sun' ? smooth(-0.8, -0.6, Math.log10(l.radiusKm / SUN_KM)) : 1) : 0;
  const reach = Math.max(f, left);
  const half = Math.max(f / 0.6, (reach + f) / 2 / (0.88 * room(app)));
  return { x: (f - reach) / 2, dist: half / Math.tan((FOV * Math.PI) / 360), min: Math.max(1, l.radiusKm * 0.5) };
}
const target = (x: number, minKm: number) => ({ kind: 'point' as const, name: HERE, pos: add(AT, [kmToAu(x), 0, 0]) as Vec3, min: kmToAu(minKm) });
const inView = (app: App, id: string) => app.viewId === id && app.engine.view.mode === 'orbit' && app.engine.view.target.kind === 'point' && app.engine.view.target.name === HERE;
const wideDist = () => (Number(star.id) > 1 ? 26 : 11.5);

/** Put the star, its neighbour and its gas where they belong. */
function arrange(app: App): void {
  const e = app.engine.life;
  const balls: LifeBall[] = [];
  const shells: LifeShell[] = [];
  if (app.viewId === 'together') {
    LIFE_STARS.forEach((s, i) => {
      const l = lifeAt(s, placeAtAge(s, 10 ** logAge));
      balls.push({ at: siblingAt(i), km: evened(l.radiusKm) * UNIT, look: l.core === 'hole' ? 'hole' : l.kelvin });
      const past = l.shell ? Math.log10(l.shell.since + 1) : 0;
      if (l.shell && l.shell.glow > 0) shells.push({ ...l.shell, at: siblingAt(i), km: UNIT * (1.5 + past * 0.3) });
    });
  } else {
    const l = now();
    balls.push({ at: AT, km: l.radiusKm, look: l.core === 'hole' ? 'hole' : l.kelvin });
    const b = app.viewId === 'planets' ? null : beside(l);
    if (b) balls.push({ at: add(AT, [kmToAu(b.x), 0, 0]), km: b.km, look: b.look === 'sun' ? 5772 : 'earth' });
    if (l.shell) shells.push({ ...l.shell, at: AT });
  }
  e.balls = balls;
  e.shells = shells;
}
const orbitOf = (au: number) => (star.id === '1' ? widened(au, star, now().mass) : au);
function move(app: App, to: number): void {
  at = Math.min(star.stages.length, Math.max(0, to));
  if (app.viewId === 'together') app.showView('close');
}

export const life: SceneDef = {
  id: 'life', q: null, title: 'The life of a star', question: 'How do stars live and die?',
  answer: [
    'A star is a tug-of-war. Its own weight tries to crush it, and the heat from the nuclear fire in the middle holds it up. While there is fuel, nothing much happens. When the fuel runs out, everything does.',
    'How it goes depends almost entirely on how heavy the star was at birth, and the heavier it is, the shorter its life. Small stars glow dimly for hundreds of billions of years. Stars like the Sun last about ten billion, swell up into red giants, and fade away as embers called white dwarfs. The heaviest last a few million, then collapse, and many of them explode as supernovae.',
    'In “With our planets” you can watch the Sun’s own future. In this model it swells past Earth’s orbit in short pulses near the end. Other models differ, and nobody is certain what will happen to Earth, but it will be far too hot to live on long before.',
    'The sizes, colours and ages come from computer models of stars. The explosion, the shapes of the gas clouds and their colours are simplified. The slider gives every stage equal room; in reality nearly all of a star’s life is spent burning hydrogen.',
  ],
  setup(app) {
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, only: [], deepSky: false, limitMag: 5 });
    app.engine.life.visible = true;
    star = lifeStar('1');
    at = sunToday();
    logAge = 7;
    running = false;
    placed = '';
    for (const [name, au, color] of ORBITS) {
      app.engine.lines.set(`life-${name}`, { space: 'world', color, alpha: name === 'Earth' ? 0.95 : 0.6, width: name === 'Earth' ? 2.5 : 1.5, pts: () => (app.viewId === 'planets' ? circle(AT, [0, 1, 0], orbitOf(au), { n: 160 }) : []) });
    }
  },
  views: [
    { id: 'close', label: 'Close up', go: (a, i) => {
      a.options({ evened: false });
      const c = closeUp(a);
      a.go({ mode: 'orbit', target: target(c.x, c.min), dist: kmToAu(c.dist), yaw: -Math.PI / 2, pitch: 0.06, fov: FOV }, i);
    } },
    { id: 'planets', label: 'With our planets', go: (a, i) => {
      a.options({ evened: false });
      a.go({ mode: 'orbit', target: target(0, SUN_KM * 0.5), dist: wideDist(), yaw: -Math.PI / 2, pitch: 0.6, fov: FOV }, i);
    } },
    { id: 'together', label: 'Five stars, same age', go: (a, i) => {
      a.options({ evened: true });
      const half = Math.max(6, (LIFE_STARS.length * GAP) / 2 / (0.94 * room(a)));
      a.go({ mode: 'orbit', target: target(0, UNIT), dist: kmToAu((half * UNIT) / Math.tan((FOV * Math.PI) / 360)), yaw: -Math.PI / 2, pitch: 0.06, fov: FOV }, i);
    } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'mass', label: 'Star', options: LIFE_STARS.map((s) => ({ value: s.id, label: s.label })), get: () => star.id, set: (v) => {
      star = lifeStar(v);
      at = v === '1' ? sunToday() : 1.5;
      running = false;
      app.showView(app.viewId === 'planets' ? 'planets' : 'close');
    } },
    { type: 'slider', id: 'life', label: 'Its life', min: 0, max: 1, step: 0.001, get: () => at / star.stages.length, set: (v) => { running = false; move(app, v * star.stages.length); }, format: (v) => lifeAt(star, v * star.stages.length).stage.name },
    { type: 'toggle', id: 'play', label: 'Play its life', get: () => running, set: (v) => { running = v; if (v) move(app, at >= star.stages.length ? 0 : at); } },
    { type: 'buttons', id: 'jump', label: '', actions: [
      { id: 'before', label: 'Previous stage', run: () => { running = false; move(app, Math.ceil(at - 0.5) - 0.5); } },
      { id: 'next', label: 'Next stage', run: () => { running = false; move(app, Math.min(star.stages.length - 0.5, Math.floor(at + 0.5) + 0.5)); } },
      { id: 'sun', label: 'The Sun today', run: () => { running = false; star = lifeStar('1'); move(app, sunToday()); app.refreshView(); } },
    ] },
    { type: 'readout', id: 'stage', label: 'What is happening', value: () => now().stage.text },
    { type: 'readout', id: 'age', label: 'Age', value: () => {
      const s = stageLength(star, at);
      const { years, stage } = now();
      if (!s) return `${span(years)}. The star is dead`;
      const share = s.share * 100;
      return `${span(years)}. ${stage.id === 'dwarf' ? 'Followed here for' : 'This stage takes'} ${span(s.years)}${share >= 1 ? `, ${num(share)}% of its life` : ''}`;
    } },
    { type: 'readout', id: 'size', label: 'Size', value: () => {
      const l = now();
      if (l.core !== 'star') return `${num(l.radiusKm * 2)} km wide`;
      const suns = l.radiusKm / SUN_KM;
      return Math.abs(suns - 1) < 0.05 ? 'As wide as the Sun' : suns > 0.1 ? `${num(suns)} times as wide as the Sun` : `${num(l.radiusKm / EARTH_KM)} times as wide as Earth`;
    } },
    { type: 'readout', id: 'light', label: 'Light', value: () => {
      const l = now();
      if (l.core === 'hole') return 'None';
      if (l.core === 'neutron') return 'Mostly X-rays, too hot to glow in colours we can see';
      return `${num(l.lum)} times as bright as the Sun, ${num(l.kelvin - 273)} °C at the surface`;
    } },
    { type: 'readout', id: 'earth', label: 'Earth', value: () => {
      const l = now();
      if (star.id !== '1') return 'Orbits are drawn only to show the size';
      const e = widened(1, star, l.mass) * KM_PER_AU;
      if (l.radiusKm > e) return 'Inside the star';
      return `The star reaches ${num((l.radiusKm / e) * 100)}% of the way to it`;
    } },
    { type: 'slider', id: 'clock', label: 'All five, at the same age', min: 4.5, max: 11.5, step: 0.002, get: () => logAge, set: (v) => { logAge = v; running = false; if (app.viewId !== 'together') app.showView('together'); }, format: (v) => span(10 ** v) },
    { type: 'readout', id: 'five', label: 'At that age', value: () => LIFE_STARS.map((s) => `${s.short}: ${lifeAt(s, placeAtAge(s, 10 ** logAge)).stage.name.toLowerCase()}`).join('. ') },
  ],
  tick(app, f) {
    if (running) {
      at = Math.min(star.stages.length, at + f.dt / PACE);
      if (at >= star.stages.length) running = false;
      app.refresh();
    }
    arrange(app);
    const v = app.engine.view;
    const key = `${star.id}:${at}`;
    if (inView(app, 'close') && v.mode === 'orbit' && placed !== key) {
      const c = closeUp(app);
      Object.assign(v, { target: target(c.x, c.min), dist: kmToAu(c.dist) });
    }
    placed = key;
  },
  labels: (app, f) => {
    const out: Label[] = [];
    const tag = (key: string, text: string, pos: Vec3, km: number, priority: number, above = false) => {
      const dir = sub(pos, f.eye);
      const px = Math.asin(Math.min(1, kmToAu(km) / len(dir))) / f.radPerPx;
      out.push({ key, text, dir, kind: 'body', priority, offset: above ? -Math.min(px, f.height * 0.36) - 24 : Math.min(px, f.height * 0.36) + 8 });
    };
    if (app.viewId === 'together') {
      LIFE_STARS.forEach((s, i) => {
        const p = placeAtAge(s, 10 ** logAge);
        const l = lifeAt(s, p);
        tag(`sib-${s.id}`, s.short, siblingAt(i), Math.max(evened(l.radiusKm), 1.2) * UNIT, 90 + i, i % 2 === 1);
      });
      return out;
    }
    const l = now();
    const gas = l.shell && l.shell.glow > 0.05 && app.viewId === 'close' ? l.shell.km : 0;
    tag('life-star', l.stage.name, AT, Math.max(l.radiusKm, gas), 99);
    if (app.viewId === 'planets') {
      ORBITS.forEach(([name, au], i) => { if (orbitOf(au) * KM_PER_AU > l.radiusKm && (name !== 'Jupiter' || wideDist() > 20)) out.push({ key: `life-${name}`, text: name, dir: sub(add(AT, [orbitOf(au) * 0.77, 0, orbitOf(au) * 0.64]), f.eye), kind: 'body', priority: 80 + i, offset: 4 }); });
      return out;
    }
    const b = beside(l);
    if (b) {
      const pos = add(AT, [kmToAu(b.x), 0, 0]);
      if (kmToAu(b.km) / len(sub(pos, f.eye)) / f.radPerPx > 1.5 && kmToAu(b.km) < 1.2 * f.view.fov * 0.01 * len(sub(pos, f.eye))) tag('life-beside', b.look === 'sun' ? 'The Sun today' : 'Earth', pos, b.km, 85);
    }
    return out;
  },
};
