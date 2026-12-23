import { lastNewMoon, moonPhase } from '../core/motion';
import { bodyAltAz, atLocalSolarHour, nextMoonPhase } from '../core/search';
import { brightness, faintest, month, RING_LIMIT, ringHeight, RINGS, SECOND, SWAPS, tide, width, type Swap } from '../core/whatif';
import { kmToAu } from '../core/units';
import { sub } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Label } from '../render/labels';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const DAY = 864e5;
let swap: Swap = SWAPS[5]!;
let rings = false;
let another = false;
/** Hours, by the Sun, and days since new moon. */
let hour = 22;
let age = 10.5;
let start = 0;

const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
const nearly = (v: number) => (v < 1.05 ? 'the same as the real Moon' : `${num(v)} times the real Moon`);
function tell(app: App): void {
  app.time(atLocalSolarHour(start + age * DAY, app.location.lon, hour));
  app.rate(0);
}
function show(app: App): void { Object.assign(app.engine.whatIf, { swap, rings, another }); }
const site = (app: App) => ({ kind: 'body' as const, body: 'earth' as const, lat: app.location.lat, lon: app.location.lon });
const clock = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;

export const whatIf: SceneDef = {
  id: 'what-if', q: null, title: 'If the sky were different', question: 'What if another planet hung in place of the Moon?',
  answer: [
    'It would be a sight, and a disaster. Jupiter at the Moon’s distance would be 40 times as wide as the Moon, and a full Jupiter would light the night like a cloudy day. It would also raise tides tens of thousands of times stronger than ours.',
    'Swap in whatever you like and stand under it. Everything is drawn at its true size for that distance, lit by the real Sun, over your own horizon.',
    'Rings are not so far-fetched. Every giant planet in our solar system has some, and Earth may have had one for a while after the crash that made the Moon. From the equator they would be a thin bright line straight overhead. From farther north or south they open into an arch.',
    'It makes the real sky look rather well arranged: a Moon big enough to light our nights and to cover the Sun exactly, and too light to do much harm.',
  ],
  setup(app) {
    swap = SWAPS[5]!; rings = false; another = false; hour = 22; age = 10.5;
    // The rings' sunlit side faces the half of Earth where it is summer, so open there.
    const year = new Date(app.today).getUTCFullYear(), summer = (y: number) => Date.UTC(y, app.location.lat >= 0 ? 5 : 11, 12);
    start = lastNewMoon(nextMoonPhase(summer(summer(year) < app.today ? year + 1 : year), 180));
    app.options({ orbits: false, bodyNames: false, starNames: false, deepSky: false, only: ['sun', 'earth', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] });
  },
  views: [
    { id: 'moon', label: 'In place of the Moon', go: (a, i) => { tell(a); show(a); a.go({ mode: 'surface', site: site(a), az: 180, alt: 40, fov: 62, track: 'moon' }, i); } },
    { id: 'rings', label: 'Rings round Earth', go: (a, i) => {
      rings = true; swap = SWAPS[0]!; tell(a); show(a);
      const { lat } = a.location, top = ringHeight(lat, RINGS[1]) ?? 20;
      a.go({ mode: 'surface', site: site(a), az: lat >= 0 ? 180 : 0, alt: Math.min(60, Math.max(18, top * 0.8)), fov: 88 }, i);
    } },
    { id: 'space', label: 'From space', go: (a, i) => { rings = true; tell(a); show(a); a.go({ mode: 'orbit', target: { kind: 'body', id: 'earth' }, dist: kmToAu(56000) * (a.engine.width < a.engine.height ? 1.7 : 1), yaw: 0.9, pitch: 0.32, fov: 45, lockSun: true }, i); } },
  ],
  controls: (app) => [
    { type: 'choice', id: 'swap', label: 'In the Moon’s place', options: SWAPS.map((s) => ({ value: s.id, label: s.name })), get: () => swap.id, set: (v) => { swap = SWAPS.find((s) => s.id === v)!; show(app); } },
    { type: 'toggle', id: 'rings', label: 'Give Earth rings like Saturn’s', get: () => rings, set: (v) => { rings = v; show(app); } },
    { type: 'toggle', id: 'another', label: 'Add a second moon', get: () => another, set: (v) => { another = v; show(app); } },
    { type: 'slider', id: 'hour', label: 'Time of day', min: 0, max: 23.98, step: 0.02, get: () => hour, set: (v) => { hour = v; tell(app); }, format: clock },
    { type: 'slider', id: 'age', label: 'Days since new', min: 0, max: 29, step: 0.1, get: () => age, set: (v) => { age = v; tell(app); }, format: (v) => `${v.toFixed(0)}, ${moonPhase(app.engine.clock.ms).name.replace(' moon', '').toLowerCase()}` },
    { type: 'readout', id: 'wide', label: 'How wide', value: () => (swap.id === 'moon' ? 'Half a degree: a pea held at arm’s length' : `${num(width(swap))} degrees, ${num(width(swap) / width(SWAPS[0]!))} times the real Moon${swap.id === 'saturn' ? '. The rings reach 40 degrees' : ''}`) },
    { type: 'readout', id: 'light', label: 'Light when full', value: () => `${nearly(brightness(swap)).replace(/^./, (c) => c.toUpperCase())}${brightness(swap) > 1000 ? '. You would hardly see a star' : brightness(swap) > 50 ? '. Easily enough to read by, and too bright for most stars' : ''}` },
    { type: 'readout', id: 'tides', label: 'Tides', value: () => { const t = tide(swap); return t < 1.05 ? 'As now' : `${num(t)} times stronger. ${t > 5000 ? 'The sea would sweep over the land, and the ground itself would flex and crack' : 'Tides of tens of metres, twice a day'}`; } },
    { type: 'readout', id: 'month', label: 'One trip round', value: () => `${num(month(swap), 3)} days${BODY[swap.body].gm > BODY.earth.gm * 1.5 ? ', with Earth doing nearly all the moving' : ''}` },
    { type: 'readout', id: 'note', label: 'What else', value: () => swap.note },
    { type: 'readout', id: 'arch', label: 'Rings from here', value: () => { const h = ringHeight(app.location.lat, RINGS[1]); return h === null ? `None. More than ${RING_LIMIT.toFixed(0)} degrees from the equator they never rise. Choose a city farther south` : `Their outer edge climbs ${h.toFixed(0)} degrees up the sky${Math.abs(app.location.lat) < 3 ? ', and you see them edge-on, as a line' : ''}. At night Earth’s shadow takes a bite out of them. In your summer you see their sunlit side, in winter their dim one`; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Sizes, phases and shadows are right. The month is left at its real length so you can compare, though it would change. A real sky would glow far brighter from all that light, and rings would shade part of Earth. The second moon is made up' },
  ],
  labels(app, f): Label[] {
    if (app.engine.travelling || !another || !f.site) return [];
    return [{ key: 'what-second', text: 'Second moon', dir: sub(app.engine.whatIf.anotherAt(f), f.eye), kind: 'place', priority: 90, offset: 12 }];
  },
  tick(app) {
    const { ms } = app.engine.clock, up = bodyAltAz('earth', 'moon', app.location.lat, app.location.lon, ms).alt > -width(swap) / 2;
    const light = (up ? brightness(swap) * moonPhase(ms).lit ** 2 : 0) + (another ? SECOND.size ** 2 / SECOND.far ** 2 / 4 : 0) + (rings && Math.abs(app.location.lat) < RING_LIMIT ? 8 : 0);
    app.engine.options.limitMag = app.engine.view.mode === 'surface' ? faintest(light) : 6.5;
  },
};
