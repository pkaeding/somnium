import { arcturusIn, canoe, crossing, GUIDES, house, ISLANDS, RISERS, toward, VOYAGE_DAYS, where, type Guide } from '../core/sailing';
import { spin } from '../core/ephemeris';
import { altAzToWorld, localFrame } from '../core/observer';
import { dot, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { skyCircle } from '../render/lines';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

let day = 0;
let view = 'pole';
let facing = 90;
let drawn = '';
const at = () => canoe(day);
const frame = (app: App) => localFrame(spin('earth', app.engine.clock.ms), 6371, at().lat, at().lon);
const spot = (app: App, alt: number, az: number): Vec3 => altAzToWorld(frame(app), alt, az);
const latText = (v: number) => (Math.abs(v) < 0.5 ? 'on the equator' : `${Math.abs(v).toFixed(0)}° ${v > 0 ? 'north' : 'south'}`);
const alt = (app: App, g: Guide) => where(g, at().lat, at().lon, app.engine.clock.ms).alt;

/** A night in May with no Moon, when all the clues are up in turn. */
const night = (app: App) => Date.UTC(new Date(app.today).getUTCFullYear(), 4, 16, 8);
function settle(app: App, instant: boolean): void {
  const { lat, lon } = at();
  const star = view === 'cross' ? GUIDES.gacrux : GUIDES.arcturus;
  if (view !== 'compass') app.time(crossing(toward(star), lon, night(app)));
  const look = view === 'pole' ? { az: 0, alt: 13, fov: 62 } : view === 'cross' ? { az: 180, alt: 13, fov: 62 } : view === 'above' ? { az: 0, alt: 88, fov: 50 } : { az: facing, alt: 17, fov: 66 };
  app.go({ mode: 'surface', site: { kind: 'body', body: 'earth', lat, lon }, ...look }, instant);
}
function map(app: App): void {
  if (view === 'compass') { app.chart(null); return; }
  const { lat, lon, west } = at();
  app.chart({ title: 'Where the canoe is', alt: `Map of the Pacific from Tahiti up to Hawaiʻi. The canoe is at ${latText(lat)}${west ? ', sailing west to the islands' : ', sailing north'}`, height: 215, lift: true, draw: (c) => {
    const got = fitCanvas(c); if (!got) return;
    const { g, w, h } = got, k = (h - 16) / 46;
    const X = (l: number) => w / 2 + (l + 150) * k, Y = (l: number) => h / 2 - (l - 2) * k;
    g.lineWidth = 1; g.textAlign = 'left';
    for (const l of [-20, -10, 0, 10, 20]) { g.strokeStyle = l ? 'rgba(236,230,216,0.12)' : 'rgba(236,230,216,0.34)'; g.beginPath(); g.moveTo(0, Y(l)); g.lineTo(w, Y(l)); g.stroke(); if (l && k < 1.5) continue; g.fillStyle = '#b9b3a6'; g.fillText(l ? `${Math.abs(l)}° ${l > 0 ? 'N' : 'S'}` : 'equator', 4, Y(l) - 4); }
    g.strokeStyle = 'rgba(143,199,255,0.4)'; g.setLineDash([3, 4]); g.beginPath(); for (let d = 0; d <= VOYAGE_DAYS; d += 0.1) { const p = canoe(d); g.lineTo(X(p.lon), Y(p.lat)); } g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#8fc7ff'; g.lineWidth = 2; g.beginPath(); for (let d = 0; d <= day; d += 0.1) { const p = canoe(d); g.lineTo(X(p.lon), Y(p.lat)); } g.lineTo(X(lon), Y(lat)); g.stroke();
    for (const i of ISLANDS) { g.fillStyle = '#9fd6a0'; g.beginPath(); g.arc(X(i.lon), Y(i.lat), i.name ? 4 : 2.5, 0, 7); g.fill(); if (i.name) { g.fillStyle = '#d6d0c4'; g.textAlign = i.name === 'Marquesas' ? 'left' : 'right'; g.fillText(i.name, X(i.lon) + (i.name === 'Marquesas' ? 8 : -9), Y(i.lat) + (i.name === 'Tahiti' && k > 1.5 ? 13 : 4)); } }
    g.fillStyle = '#f0c15a'; g.beginPath(); g.arc(X(lon), Y(lat), 5, 0, 7); g.fill();
  } });
}
/** Upright line from the horizon to a star. */
const height = (app: App, g: Guide, side = 0): Vec3[] => { const p = where(g, at().lat, at().lon, app.engine.clock.ms); return p.alt < 0.5 ? [] : Array.from({ length: 25 }, (_, i) => spot(app, (p.alt * i) / 24, p.az + side)); };

export const sailing: SceneDef = {
  id: 'star-sailing', q: null, title: 'Sailing by the stars', question: 'How did people cross oceans by the stars?',
  answer: [
    'By knowing the sky by heart. A star’s height tells you how far north or south you are. The place where it rises tells you which way you are heading.',
    'Follow a canoe from Tahiti to Hawaiʻi. Watch the pole star climb out of the sea as it crosses the equator, and the Southern Cross sink behind. When Arcturus passes straight overhead, you are level with Hawaiʻi.',
    'Navigators aimed on purpose to one side of the islands, upwind. Once they reached the right latitude they turned and ran down it with the wind behind them. That way they knew which way to turn.',
    'In Hawaiʻi, Arcturus is Hōkūleʻa, often translated “star of gladness”. The canoe of that name sailed from Hawaiʻi to Tahiti in 1976, guided without instruments by Mau Piailug of Satawal. It has since been round the world.',
    'The stars were only part of it. By day, and under cloud, navigators steered by the Sun, by the feel of ocean swells under the hull, and by birds that sleep on land.',
  ],
  perView: true,
  setup(app) {
    day = 14; facing = 90; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, deepSky: false, only: ['sun', 'earth'], limitMag: 5.8 });
    app.engine.surface.hills = 0;
    app.engine.surface.sea = true;
    const L = app.engine.lines;
    L.set('sail-turn', { space: 'sky', color: '#8fc7ff', width: 1.2, alpha: 0.45, pts: () => (view === 'pole' ? skyCircle(spin('earth', app.engine.clock.ms).pole, 12) : []) });
    L.set('sail-pole', { space: 'sky', color: '#f0c15a', width: 2, alpha: 0.9, pts: () => (view === 'pole' ? height(app, GUIDES.polaris) : []) });
    L.set('sail-top', { space: 'sky', color: '#f0c15a', width: 2, alpha: 0.9, pts: () => (view === 'cross' ? height(app, GUIDES.gacrux) : []) });
    L.set('sail-low', { space: 'sky', color: '#8fc7ff', width: 2, alpha: 0.9, pts: () => (view === 'cross' ? height(app, GUIDES.acrux, 3) : []) });
    L.set('sail-over', { space: 'sky', color: '#f0c15a', width: 2, alpha: 0.9, pts: () => (view === 'above' ? skyCircle(frame(app).up, 1.2, 48) : []) });
    L.set('sail-path', { space: 'sky', color: '#8fc7ff', width: 1.5, alpha: 0.6, dashes: 60, pts: () => { if (view !== 'above') return []; const p = spin('earth', app.engine.clock.ms).pole; return skyCircle(p, 90 - Math.asin(dot(p, toward(GUIDES.arcturus))) * 57.2958, 200); } });
    // Paths of the bright stars, and the edges of the houses.
    for (const g of RISERS) L.set(`sail-${g.id}`, { space: 'sky', color: '#8fc7ff', width: 1.2, alpha: 0.4, pts: () => { if (view !== 'compass') return []; const p = spin('earth', app.engine.clock.ms).pole; return skyCircle(p, 90 - Math.asin(dot(p, toward(g))) * 57.2958, 160); } });
    for (let i = 0; i < 32; i++) L.set(`sail-h${i}`, { space: 'sky', color: '#f0c15a', width: 1.5, alpha: 0.8, pts: () => (view === 'compass' ? [spot(app, 0, (i + 0.5) * 11.25), spot(app, 2.5, (i + 0.5) * 11.25)] : []) });
  },
  views: ([['pole', 'The pole star'], ['cross', 'The Southern Cross'], ['above', 'The star overhead'], ['compass', 'The star compass']] as const).map(([id, label]) => ({ id, label, go: (a: App, i: boolean) => {
    view = id; drawn = '';
    a.rate(0);
    a.options({ constellations: id === 'cross' });
    if (id === 'compass') a.time(night(a) - 2 * 36e5);
    settle(a, i);
    if (id === 'compass') a.rate(600);
  } })),
  controls: (app) => [
    { type: 'slider', id: 'day', label: 'Days since leaving Tahiti', min: 0, max: Number(VOYAGE_DAYS.toFixed(1)), step: 0.1, get: () => day, set: (v) => { day = v; settle(app, true); }, format: (v) => `day ${Math.round(v)}` },
    { type: 'readout', id: 'lat', label: 'The canoe', value: () => { const p = at(); return `${latText(p.lat)[0]!.toUpperCase()}${latText(p.lat).slice(1)}, ${day >= VOYAGE_DAYS - 0.1 ? 'and in sight of land' : p.west ? 'running west to the islands' : 'sailing north'}`; } },
    ...(view === 'pole' ? [
      { type: 'readout' as const, id: 'clue', label: 'The pole star', value: () => { const a = alt(app, GUIDES.polaris); return a < 0.5 ? 'Below the horizon. It can’t be seen from south of the equator' : `${a.toFixed(0)}° up, so you are about ${a.toFixed(0)}° north. It is that simple`; } },
      { type: 'readout' as const, id: 'why', label: 'Why it works', value: () => 'The star is almost exactly over the North Pole. There it is overhead, and at the equator it sits on the horizon. All night the others wheel round it' },
      { type: 'readout' as const, id: 'hand', label: 'Measuring without tools', value: () => 'Stretch out your arm. A fist is about 10° wide, and a little finger about 1°. Navigators know the size of their own hands against the stars' },
    ] : view === 'cross' ? [
      { type: 'readout' as const, id: 'clue', label: 'The Cross, standing upright', value: () => { const [t, l] = [alt(app, GUIDES.gacrux), alt(app, GUIDES.acrux)]; const gap = t - l; return `Top star ${t.toFixed(0)}° up, bottom star ${l.toFixed(0)}°. ${Math.abs(l - gap) < 1 ? 'The gap below the Cross matches the Cross itself. You are level with Hawaiʻi' : l > gap ? 'The gap below it is bigger than the Cross. Keep going north' : 'The gap below it is smaller than the Cross. You have gone too far north'}`; } },
      { type: 'readout' as const, id: 'why', label: 'Why it works', value: () => 'For each degree you sail north, every star in the south sinks by a degree. The Cross is its own ruler: six degrees from top to bottom' },
    ] : view === 'above' ? [
      { type: 'readout' as const, id: 'clue', label: 'Arcturus at its highest', value: () => { const p = where(GUIDES.arcturus, at().lat, at().lon, app.engine.clock.ms), off = 90 - p.alt; return off < 1 ? 'Straight overhead. You are level with the Big Island of Hawaiʻi' : `Passes ${off.toFixed(0)}° ${at().lat < 19.05 ? 'north' : 'south'} of overhead`; } },
      { type: 'readout' as const, id: 'why', label: 'Why it works', value: () => 'Each star passes overhead at one latitude only. Tahiti’s star is Sirius. From a rolling deck this is the least exact of the clues' },
      { type: 'readout' as const, id: 'past', label: 'For the first settlers', value: () => `Earth’s slow wobble moves the stars. Around the year 1200 Arcturus passed over ${arcturusIn(1200).toFixed(0)}° north, a little beyond the main islands. Today it fits better than it did then` },
    ] : [
      { type: 'choice' as const, id: 'face', label: 'Look', options: [{ value: '0', label: 'North' }, { value: '90', label: 'East' }, { value: '180', label: 'South' }, { value: '270', label: 'West' }], get: () => String(facing), set: (v: string) => { facing = Number(v); settle(app, false); } },
      { type: 'readout' as const, id: 'clue', label: 'On the horizon now', value: () => {
        const near = RISERS.map((g) => ({ g, ...where(g, at().lat, at().lon, app.engine.clock.ms) })).filter((p) => Math.abs(p.alt) < 6).sort((a, b) => Math.abs(a.alt) - Math.abs(b.alt))[0];
        if (!near) return 'No bright star just now. Another will be along soon';
        const h = house(near.az); return `${near.g.name} is ${near.az < 180 ? 'rising' : 'setting'} in the house called ${h.name}${h.quarter ? `, in the ${h.quarter} quarter` : ''}`;
      } },
      { type: 'readout' as const, id: 'why', label: 'Why it works', value: () => 'A star rises in the same place every night of your life. When it climbs too high to steer by, another comes up behind it along the same path' },
      { type: 'readout' as const, id: 'houses', label: 'The houses', value: () => 'This compass is held in the mind. It splits the horizon into 32 houses, as taught by the Hawaiian navigator Nainoa Thompson. Other islands had their own' },
    ]),
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The stars are where they would be, on a moonless night in May. The route is simplified, and a day’s sailing is taken as 120 sea miles. Real winds and currents bend it' },
  ],
  tick(app) {
    const key = `${view}/${day}`;
    if (key !== drawn) { drawn = key; map(app); }
  },
  labels: (app): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, dir: Vec3, offset = 8): Label => ({ key, text, dir, kind: 'place', priority: 120, offset });
    const up = (g: Guide) => alt(app, g) > 0.5;
    if (view === 'pole') return up(GUIDES.polaris) ? [tag('sail-p', `Pole star, ${alt(app, GUIDES.polaris).toFixed(0)}° up`, toward(GUIDES.polaris), -26)] : [tag('sail-p', 'Pole star is below the sea', spot(app, 3, 0), -10)];
    if (view === 'cross') return [tag('sail-t', `Gacrux, ${alt(app, GUIDES.gacrux).toFixed(0)}°`, toward(GUIDES.gacrux), -24), ...(up(GUIDES.acrux) ? [tag('sail-l', `Acrux, ${alt(app, GUIDES.acrux).toFixed(0)}°`, spot(app, alt(app, GUIDES.acrux), 192), -8)] : [])];
    if (view === 'above') return [tag('sail-a', 'Arcturus (Hōkūleʻa)', toward(GUIDES.arcturus), 10), tag('sail-o', 'Straight overhead', frame(app).up, -40)];
    return [
      ...Array.from({ length: 32 }, (_, i): Label => ({ ...tag(`sail-n${i}`, house(i * 11.25).name, spot(app, 0, i * 11.25), 6), priority: 110 })),
      ...RISERS.filter(up).map((g) => ({ ...tag(`sail-s-${g.id}`, g.name, toward(g)), kind: 'star' as const, priority: 90 })),
    ];
  },
};
