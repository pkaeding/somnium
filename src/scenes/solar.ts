import { orbitNormal } from '../core/kepler';
import { osculatingOrbit, position, spin, type Spin } from '../core/ephemeris';
import { moonEclipticLatitude, nextLunarEclipse, nextSolarEclipse, previousEclipse, sunCovered, type EclipseEvent } from '../core/eclipse';
import { bodyFrame } from '../core/observer';
import { nextMissedEclipse, subPoint } from '../core/search';
import { DEG, formatDistance, formatLightTime, kmToAu } from '../core/units';
import { angle, dist, scale, sub } from '../core/vec';
import { deg, type OrbitView, type TargetRef } from '../core/view';
import { BODIES, BODY, PLANETS, type BodyId } from '../data/bodies';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const body = (id: BodyId): TargetRef => ({ kind: 'body', id });
export const orbitView = (id: BodyId, dist_: number, yaw: number, pitch: number, extra: Partial<OrbitView> = {}): OrbitView =>
  ({ mode: 'orbit', target: body(id), dist: dist_, yaw: deg(yaw), pitch: deg(pitch), fov: 50, ...extra });
const DAY = 86400000;

export const solarSystem: SceneDef = {
  id: 'solar-system', q: 1, title: 'Where everything is', question: 'Where are the objects in the solar system?',
  answer: [
    'The planets are where they really are at the date shown below. Four small rocky ones huddle near the Sun; four giants are spread far apart beyond them.',
    'The hard part to picture is how empty it is. At true size every planet is smaller than a pixel from here, so they are drawn enlarged. Drag the size slider down to 1 to see the honest version.',
  ],
  setup(app) {
    app.options({ enlarge: 10 ** 2.6, orbits: true });
    app.rate(DAY / 1000 * 2);
  },
  views: [
    { id: 'inner', label: 'Inner planets', go: (a, i) => a.go(orbitView('sun', 4.6, 40, 38), i) },
    { id: 'all', label: 'Whole system', go: (a, i) => a.go(orbitView('sun', 78, 40, 32), i) },
    { id: 'above', label: 'From above', go: (a, i) => a.go(orbitView('sun', 90, 40, 88), i) },
  ],
  controls(app) {
    let jump: BodyId = 'sun';
    return [
      { type: 'slider', id: 'enlarge', label: 'Planet size', min: 0, max: 3, step: 0.01, get: () => Math.log10(app.engine.options.enlarge), set: (v) => app.options({ enlarge: v < 0.02 ? 1 : 10 ** v }), format: (v) => (v < 0.02 ? 'true size' : `×${Math.round(10 ** v)}`) },
      { type: 'choice', id: 'jump', label: 'Go to', options: BODIES.filter((b) => b.kind !== 'moon').map((b) => ({ value: b.id, label: b.name })), get: () => jump, set: (v) => { jump = v as BodyId; app.select(body(jump)); } },
      { type: 'readout', id: 'light', label: 'Sunlight reaches it in', value: () => {
        const v = app.engine.view;
        const id = v.mode === 'orbit' && v.target.kind === 'body' && v.target.id !== 'sun' ? v.target.id : 'earth';
        const d = dist(position(id, app.engine.clock.ms), [0, 0, 0]);
        return `${BODY[id].name}: ${formatLightTime(d)} (${formatDistance(d)})`;
      } },
    ];
  },
};

export const orbitalPlanes: SceneDef = {
  id: 'orbital-planes', q: 2, title: 'One flat plane?', question: "Are the planets' orbits on one plane?",
  answer: [
    'Very nearly. Seen edge-on, the eight planets keep within a few degrees of one another, because they all formed from the same flat spinning disc of gas and dust. The yellow sheet is the plane of Earth\'s orbit, the ecliptic.', 'The flat sheet that an orbit lies in is its orbital plane, and each planet\'s is tilted a little differently. Average them all, giving the most say to the bodies with the most motion, and you get the invariable plane. The planets\' own planes slowly wobble about it, while it stays put. Jupiter\'s is very close to it. Earth\'s is about 1.6 degrees off.',
    'Pluto is the rebel at 17 degrees. The flatness is why, in our sky, the Sun, Moon and planets all follow the same narrow track through the zodiac.',
  ],
  setup(app) {
    app.options({ enlarge: 1, orbits: true, eclipticPlane: true });
    app.rate(DAY / 1000 * 30);
  },
  views: [
    { id: 'edge', label: 'Edge-on', go: (a, i) => a.go(orbitView('sun', 72, 25, 1.5), i) },
    { id: 'inner-edge', label: 'Inner planets, edge-on', go: (a, i) => a.go(orbitView('sun', 3.8, 25, 2), i) },
    { id: 'tilted', label: 'From above', go: (a, i) => a.go(orbitView('sun', 95, 25, 40), i) },
  ],
  controls: (app) => {
    let pick: BodyId = 'pluto';
    const inc = (id: BodyId) => Math.acos(Math.min(1, orbitNormal(osculatingOrbit(id, app.engine.clock.ms))[1])) / DEG;
    app.engine.orbits.highlight = pick;
    return [
      { type: 'slider', id: 'tilt', label: 'Exaggerate the tilts', min: 1, max: 8, step: 0.1, get: () => app.engine.options.tilt, set: (v) => app.options({ tilt: v }), format: (v) => (v === 1 ? 'real' : `×${v.toFixed(1)}`) },
      { type: 'toggle', id: 'plane', label: "Show the plane of Earth's orbit", get: () => app.engine.options.eclipticPlane, set: (v) => app.options({ eclipticPlane: v }) },
      { type: 'choice', id: 'pick', label: 'Highlight', options: [...PLANETS, 'pluto' as BodyId].map((id) => ({ value: id, label: BODY[id].name })), get: () => pick, set: (v) => { pick = v as BodyId; app.engine.orbits.highlight = pick; } },
      { type: 'readout', id: 'incl', label: 'Tilt from Earth\'s orbit', value: () => `${BODY[pick].name}: ${inc(pick).toFixed(1)}°` },
    ];
  },
};

function eclipseScene(type: 'solar' | 'lunar'): Pick<SceneDef, 'setup' | 'controls' | 'tick'> & { current(app: App): EclipseEvent } {
  let ev: EclipseEvent | null = null;
  let missed = false;
  const next = type === 'solar' ? nextSolarEclipse : nextLunarEclipse;
  const current = (app: App): EclipseEvent => {
    if (ev) return ev;
    // Open on the next total one: the clearest example.
    let e = next(app.today);
    while (e.kind !== 'total') e = next(e.peak + 10 * DAY);
    return (ev = e);
  };
  const jump = (app: App, e: EclipseEvent) => {
    ev = e;
    missed = false;
    app.time(e.peak);
    app.refreshView();
  };
  return {
    current,
    setup(app) {
      ev = null;
      missed = false;
      app.options({ enlarge: 1, orbits: true, shadows: true });
      app.engine.shadows.caster = type === 'solar' ? 'moon' : 'earth';
      app.time(current(app).peak);
      app.rate(0);
    },
    controls: (app) => [
      { type: 'buttons', id: 'step', label: 'Real eclipses', actions: [
        { id: 'prev', label: 'Previous', run: () => jump(app, previousEclipse(type, current(app).peak - DAY)) },
        { id: 'next', label: 'Next', run: () => jump(app, next(current(app).peak + 10 * DAY)) },
        { id: 'miss', label: `A ${type === 'solar' ? 'new' : 'full'} moon that misses`, run: () => { app.time(nextMissedEclipse(app.engine.clock.ms + DAY, type)); missed = true; app.showView('side'); } },
      ] },
      { type: 'slider', id: 'minutes', label: 'Time from mid-eclipse', min: -240, max: 240, step: 1,
        get: () => Math.max(-240, Math.min(240, (app.engine.clock.ms - current(app).peak) / 60000)),
        set: (v) => { app.time(current(app).peak + v * 60000); app.rate(0); },
        format: (v) => `${v < 0 ? '−' : '+'}${Math.floor(Math.abs(v) / 60)}h ${String(Math.round(Math.abs(v) % 60)).padStart(2, '0')}m` },
      { type: 'readout', id: 'kind', label: 'This one', value: () => {
        if (missed) return `${app.formatDate()}: no eclipse. The shadow passes ${type === 'solar' ? 'above or below Earth' : 'above or below the Moon'}.`;
        const e = current(app);
        return `${e.kind[0]!.toUpperCase()}${e.kind.slice(1)}, ${new Date(e.peak).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}`;
      } },
      { type: 'readout', id: 'height', label: "Moon's height off Earth's orbital plane", value: () => {
        const b = moonEclipticLatitude(app.engine.clock.ms);
        return `${Math.abs(b).toFixed(1)}° ${b >= 0 ? 'above' : 'below'}`;
      } },
    ],
  };
}

const solar = eclipseScene('solar');
const groundSpot = (app: App) => {
  const e = solar.current(app);
  if (e.lat !== undefined && e.lon !== undefined) return { lat: e.lat, lon: e.lon };
  return subPoint('earth', 'sun', app.engine.clock.ms); // partial: no central track
};
export const solarEclipse: SceneDef = {
  id: 'solar-eclipse', q: 3, title: 'Solar eclipse', question: 'How does a solar eclipse work?',
  answer: [
    'The Moon passes between us and the Sun, and its shadow lands on Earth. The dark orange cone is the full shadow, the umbra. It has tapered almost to a point by the time it gets here, so only a spot, usually 100 to 250 km wide, sees a total eclipse. The wide blue cone, the penumbra, is where part of the Sun is hidden.',
    'It works because of a coincidence: the Sun is 400 times wider than the Moon, and about 400 times farther away.',
    'Why not every month? The Moon\'s orbit is tilted 5 degrees, so at most new moons the shadow sails over or under Earth. Try “A new moon that misses”.',
  ],
  setup: (app) => solar.setup(app),
  views: [
    { id: 'side', label: 'From the side', go: (a, i) => { a.inset(null); a.options({ shadows: true }); a.go({ ...orbitView('earth', 0.0036, 78, 10, { lockSun: true }), target: { kind: 'between', a: 'earth', b: 'moon', t: 0.5 } }, i); } },
    { id: 'shadow', label: 'The shadow on Earth', go: (a, i) => { a.inset(null); a.options({ shadows: false }); a.go(orbitView('earth', kmToAu(27000), 14, 8, { lockSun: true }), i); } },
    { id: 'ground', label: 'Standing in the shadow', go: (a, i) => { a.inset(null); a.go({ mode: 'surface', site: { kind: 'body', body: 'earth', ...groundSpot(a) }, az: 180, alt: 40, fov: 7, track: 'sun' }, i); } },
  ],
  controls: (app) => [...solar.controls(app), {
    type: 'readout', id: 'covered', label: 'Sun hidden at the best spot', value: () => {
      const ms = app.engine.clock.ms;
      const { lat, lon } = groundSpot(app);
      return `${(100 * sunCovered(bodyFrame('earth', ms, lat, lon).origin, position('moon', ms), kmToAu(BODY.moon.radiusKm))).toFixed(0)}%`;
    },
  }],
};

const lunar = eclipseScene('lunar');
export const lunarEclipse: SceneDef = {
  id: 'lunar-eclipse', q: 4, title: 'Lunar eclipse', question: 'How does a lunar eclipse work?',
  answer: [
    'The same three bodies in the other order. The Moon passes through Earth\'s shadow. The full shadow, the umbra, is more than two and a half times as wide as the Moon, so the eclipse lasts for hours and everyone on the night side of Earth sees it at once.',
    'The Moon turns red rather than black because Earth\'s air bends some sunlight into the shadow. Stand on the Moon during one and you would see a ring of every sunrise and sunset on Earth.',
    'It can only happen at full moon, and the same 5 degree tilt means most full moons miss the shadow.',
  ],
  setup: (app) => lunar.setup(app),
  views: [
    { id: 'side', label: 'From the side', go: (a, i) => a.go({ ...orbitView('earth', 0.0038, 100, 10, { lockSun: true }), target: { kind: 'between', a: 'earth', b: 'moon', t: 0.55 } }, i) },
    { id: 'ground', label: 'The Moon from Earth', go: (a, i) => {
      const p = subPoint('earth', 'moon', a.engine.clock.ms);
      a.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat: p.lat > 0 ? p.lat - 25 : p.lat + 25, lon: p.lon }, az: 180, alt: 60, fov: 2.4, track: 'moon' }, i);
    } },
    { id: 'moon', label: 'Earth from the Moon', go: (a, i) => a.go({ mode: 'surface', site: { kind: 'body', body: 'moon', lat: -35, lon: 5 }, az: 0, alt: 50, fov: 9, track: 'earth' }, i) },
  ],
  controls: (app) => lunar.controls(app),
};

const face = { mode: 'real' as 'real' | 'none' | 'fast', since: 0 };
/** The Moon's spin under each "what if". */
export function pretendMoonSpin(mode: 'none' | 'fast', since: number, ms: number): Spin {
  const s0 = spin('moon', since);
  if (mode === 'none') return s0;
  const a = ((ms - since) / DAY / 27.32) * 2 * Math.PI * 3;
  const y = { x: s0.pole[1] * s0.prime[2] - s0.pole[2] * s0.prime[1], y: s0.pole[2] * s0.prime[0] - s0.pole[0] * s0.prime[2], z: s0.pole[0] * s0.prime[1] - s0.pole[1] * s0.prime[0] };
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { pole: s0.pole, prime: [s0.prime[0] * c + y.x * s, s0.prime[1] * c + y.y * s, s0.prime[2] * c + y.z * s] };
}
export const moonFace: SceneDef = {
  id: 'moon-face', q: 5, title: "The Moon's one face", question: 'Why do we only see one side of the Moon?',
  answer: [
    'Not because it doesn\'t spin. It spins exactly once per orbit, so it turns just enough to keep the same face toward us. The marker is stuck to the near side: watch it always point at Earth, while turning through every compass direction.',
    'Now choose “No spin”. The marker holds still against the stars and, in the inset view from Earth, the far side comes round. Tides raised by Earth braked the Moon into this lock long ago. It is called tidal locking.',
    'Leave it on “Real” and watch the inset closely. The Moon rocks a little, a motion called libration, which lets us see 59% of its surface over time. And the far side is not dark: it gets as much sunlight as the near side.',
  ],
  setup(app) {
    face.mode = 'real';
    app.engine.spinOverride.clear();
    app.options({ enlarge: 12, orbits: true, only: ['sun', 'earth', 'moon'] });
    app.rate((DAY / 1000) * 2.2);
  },
  views: [
    { id: 'above', label: 'From above', go: (a, i) => { a.inset(moonInset()); a.go(orbitView('earth', 0.03, 30, 62), i); } },
    { id: 'moon', label: 'Near the Moon', go: (a, i) => { a.inset(moonInset()); a.go(orbitView('moon', 0.0011, 60, 25), i); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'spin', label: "The Moon's spin", options: [{ value: 'real', label: 'Real: one turn per orbit' }, { value: 'none', label: 'No spin' }, { value: 'fast', label: 'Three turns per orbit' }],
      get: () => face.mode,
      set: (v) => {
        face.mode = v as typeof face.mode;
        face.since = app.engine.clock.ms;
        app.engine.spinOverride.clear();
        if (v !== 'real') app.engine.spinOverride.set('moon', (ms) => pretendMoonSpin(v as 'none' | 'fast', face.since, ms));
        app.resetEphemeris();
      } },
    { type: 'readout', id: 'wobble', label: 'Near-side centre is off by', value: () => {
      const ms = app.engine.clock.ms;
      const s = app.engine.spinOverride.get('moon')?.(ms) ?? spin('moon', ms);
      return `${(angle(s.prime, scale(sub(position('moon', ms), position('earth', ms)), -1)) / DEG).toFixed(1)}°`;
    } },
  ],
  labels: (_app, f) => {
    const m = f.pos.get('moon')!;
    const s = f.spin.get('moon')!;
    const r = kmToAu(BODY.moon.radiusKm * f.options.enlarge);
    return [{ key: 'near-side', text: 'near side', kind: 'place', priority: 97, offset: -8, dir: sub([m[0] + s.prime[0] * r * 2.2, m[1] + s.prime[1] * r * 2.2, m[2] + s.prime[2] * r * 2.2], f.eye) }];
  },
};
const moonInset = () => ({
  title: 'The Moon from Earth',
  view: { mode: 'surface', site: { kind: 'body', body: 'earth', lat: 0, lon: 0 }, az: 0, alt: 0, fov: 0.75, track: 'moon' } as const,
  options: { atmosphere: false, ground: false, galaxy: false, orbits: false, constellations: false },
});
