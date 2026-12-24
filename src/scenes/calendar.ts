import { dayOut, leap, RULES, slip, YEAR, type Rule } from '../core/calendar';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import { circle } from '../render/lines';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import { fitCanvas } from '../ui/canvas';
import type { SceneDef } from './types';

let view = 'dial';
let rule: Rule = 'none';
let years = 0;
let running = true;
let last = 0;
let drawn = '';
/** Laps since the start, for the second view. */
let laps = 0;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], SPRING = 78.5, END = 3000, R = 1.55;
const SEASONS = [['Spring', '#9be28c'], ['Summer', '#ffd36b'], ['Autumn', '#ff9b5a'], ['Winter', '#8fc8ff']] as const;
/** Day of the year to a place on the dial, January at the top, going clockwise. */
const spot = (day: number, r = R): Vec3 => { const a = (2 * Math.PI * day) / 365.25; return [r * Math.sin(a), r * Math.cos(a), 0]; };
const date = (day: number) => { const d = ((Math.floor(day) % 365) + 365) % 365, m = STARTS.filter((s) => s <= d).length - 1; return `${d - STARTS[m]! + 1} ${MONTHS[m]!}`; };
const off = () => slip(Math.round(years), rule);
const n = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');
/** Earth's place after whole calendar years, with the shortfall drawn this many times too big. */
const BIG = 25;
const around = (l: number): Vec3 => { const a = 2 * Math.PI * l; return [1.35 * Math.cos(a), 0, -1.35 * Math.sin(a)]; };
function graph(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas); if (!got) return;
  const { g, w, h } = got, foot = h - 18, X = (y: number) => 40 + (y / END) * (w - 52), Y = (d: number) => 8 + ((60 - Math.max(-30, Math.min(60, d))) / 90) * (foot - 12);
  g.fillStyle = '#b9b3a6'; g.textAlign = 'left'; g.fillText('+60 d', 0, Y(60) + 6); g.fillText('0', 0, Y(0) + 3); g.fillText('−30 d', 0, Y(-30)); g.textAlign = 'center'; for (const y of [0, 1000, 2000, 3000]) g.fillText(String(y), Math.min(w - 14, X(y)), h - 4);
  for (const r of Object.keys(RULES) as Rule[]) { g.strokeStyle = r === rule ? '#f0c15a' : 'rgba(236,230,216,0.35)'; g.lineWidth = r === rule ? 2.4 : 1.2; g.beginPath(); for (let y = 0; y <= END; y += 20) { const d = slip(y, r); if (d > 60) break; (y === 0 ? g.moveTo : g.lineTo).call(g, X(y), Y(d)); } g.stroke(); }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X(years), Y(off()), 4, 0, 7); g.fill();
}
const chart = (app: App) => app.chart(view === 'dial' ? { title: 'Days the seasons have slipped, over 3,000 years', alt: `After ${Math.round(years)} years: ${off().toFixed(1)} days`, height: 110, lift: true, draw: graph } : null);

export const calendar: SceneDef = {
  id: 'why-leap-years', q: null, title: 'Why we have leap years', question: 'Why do we have leap years?',
  answer: [
    'Because the Earth doesn’t care about our calendar. It takes 365 days and almost 6 hours to go round the Sun. If every year had 365 days, we would start each new year 6 hours too soon, and the seasons would slide through the months.',
    'So every four years we wait one more day. But 6 hours is a little too much: it is really 5 hours, 48 minutes and 45 seconds. By 1582 the calendar was ten days out. Pope Gregory XIII had ten days struck out, and dropped three leap years in every 400. We still use his Gregorian calendar.',
    'That is why 2000 was a leap year, but 1900 wasn’t and 2100 won’t be.',
  ],
  perView: true,
  setup(app) {
    view = 'dial'; rule = 'none'; years = 0; laps = 0; running = true; drawn = '';
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, only: [], limitMag: 4, deepSky: false, galaxy: false });
    const L = app.engine.lines, on = (id: string, f: () => Vec3[]) => () => (view === id ? f().map(onStage) : []);
    SEASONS.forEach(([, color], i) => L.set(`cl-s${i}`, { space: 'world', color, width: 7, alpha: 0.9, pts: on('dial', () => Array.from({ length: 31 }, (_, k) => spot(SPRING + off() + 91.31 * (i + k / 30), 1.18))) }));
    L.set('cl-rim', { space: 'world', color: '#ece6d8', width: 1.4, alpha: 0.6, pts: on('dial', () => circle([0, 0, 0], [0, 0, 1], R - 0.18)) });
    STARTS.forEach((d, i) => L.set(`cl-m${i}`, { space: 'world', color: '#ece6d8', width: 1.4, alpha: 0.6, pts: on('dial', () => [spot(d, R - 0.18), spot(d, R - 0.02)]) }));
    L.set('cl-hand', { space: 'world', color: '#9be28c', width: 2.4, alpha: 1, pts: on('dial', () => [[0, 0, 0], spot(SPRING + off(), R - 0.18)]) });
    L.set('cl-path', { space: 'world', color: '#7fb4ff', width: 1.4, alpha: 0.6, pts: on('why', () => circle([0, 0, 0], [0, 1, 0], 1.35)) });
    L.set('cl-start', { space: 'world', color: '#9be28c', width: 2, alpha: 0.9, pts: on('why', () => [[1.1, 0, 0], [1.75, 0, 0]]) });
  },
  views: [
    { id: 'dial', label: 'Watch the seasons slip', go: (a, i) => { view = 'dial'; drawn = ''; a.engine.stage.balls = []; a.engine.marks.marks = []; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The year', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } },
    { id: 'why', label: 'Six hours short', go: (a, i) => { view = 'why'; drawn = ''; laps = 0; running = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'The Sun', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8, yaw: -Math.PI / 2, pitch: 0.85, fov: 45 }, i); } },
  ],
  controls: () => (view === 'dial' ? [
    { type: 'choice', id: 'rule', label: 'Add a leap day', options: (Object.keys(RULES) as Rule[]).map((r) => ({ value: r, label: RULES[r].name })), get: () => rule, set: (v) => { rule = v as Rule; } },
    { type: 'slider', id: 'years', label: 'Years from now', min: 0, max: END, step: 1, get: () => Math.round(years), set: (v) => { years = v; running = false; }, format: (v) => n(v, 4) },
    { type: 'toggle', id: 'run', label: 'Let the years run', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'spring', label: 'Spring in the north begins', value: () => { const o = off(); return `About ${date(SPRING + o)}${Math.abs(o) < 1.6 ? '. Still in place' : Math.abs(o) > 365 ? '. The seasons have been right round the calendar' : `. ${Math.round(Math.abs(o))} days ${o > 0 ? 'late' : 'early'}`}`; } },
    { type: 'readout', id: 'day', label: 'This rule is a day out after', value: () => `About ${n(dayOut(rule), rule === 'none' ? 1 : 2)} years` },
    { type: 'readout', id: 'lost', label: 'The missing days', value: () => 'In 1582, in Rome, Thursday 4 October was followed by Friday 15 October. Britain waited until 1752 and Russia until 1918. That is why Russia’s October Revolution is remembered in November' },
    { type: 'readout', id: 'moon', label: 'Other ways', value: () => 'The Islamic year has 12 real months of the Moon, about 354 days, so Ramadan moves through all the seasons. The Hebrew and Chinese calendars follow the Moon too, but add a whole month now and then to keep up with the Sun' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'It counts real leap days, from the year 2000. The seasons are drawn equally long; they differ by a few days. Over thousands of years the Earth’s own turning slows too, and that is left out' },
  ] : [
    { type: 'toggle', id: 'run', label: 'Let it go round', get: () => running, set: (v) => { running = v; } },
    { type: 'readout', id: 'count', label: 'New Years so far', value: () => `${Math.floor(laps)}. ${laps < 1 ? 'Watch where it is at the first one' : laps < 4 ? `The Earth is ${n(Math.floor(laps) * (YEAR - 365) * 24)} hours short of the line` : 'After four, we wait a day, and it catches up'}` },
    { type: 'readout', id: 'leap', label: 'Which years?', value: () => `${[2028, 2096, 2100, 2104, 2400].map((y) => `${y} ${leap(y, 'gregorian') ? 'yes' : 'no'}`).join(', ')}` },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => `The shortfall is drawn ${BIG} times too big, or you couldn’t see it. Sizes are not to scale` },
  ]),
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; const go = running && !app.engine.travelling;
    if (view === 'dial') { if (go) { years = Math.min(END, years + dt * 25); if (years >= END) running = false; } const key = `${rule}/${Math.round(years)}`; if (key !== drawn) { drawn = key; chart(app); } return; }
    if (drawn !== 'why') { drawn = 'why'; chart(app); }
    if (go) { laps += dt * 0.16; if (laps > 4.99) laps = 0; }
    const short = (k: number) => ((k % 4) * (YEAR - 365) * BIG) / YEAR, k = Math.floor(laps), here = around(laps * 1 - short(k) - (laps - k) * (short(k + 1 > 3.5 ? 3 : k + 1) - short(k)));
    app.engine.stage.balls = [{ id: 'sun', pos: [0, 0, 0], r: 0.22, spin: { pole: [0, 1, 0], prime: [1, 0, 0] }, sun: [9, 9, 9] }, { id: 'earth', pos: here, r: 0.13, spin: { pole: [0.35, 0.93, 0], prime: [0.93, -0.35, 0] }, sun: [0, 0, 0], ambient: 0.12 }];
    app.engine.marks.marks = Array.from({ length: Math.min(3, k) }, (_, i) => ({ pos: onStage(around(-short(i + 1))), color: '#f0c15a', px: 18, ring: true }));
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, at: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(at), f.eye), kind: 'place', priority: 110, offset });
    if (view === 'dial') return [...MONTHS.map((m, i) => tag(`cl-${i}`, m.slice(0, 3), spot(STARTS[i]! + 15, R + 0.02))), ...SEASONS.map(([s], i) => tag(`cl-n${i}`, s, spot(SPRING + off() + 91.31 * (i + 0.5), 0.82)))];
    return [tag('cl-g', 'The start line', [1.75, 0, 0], -24), ...Array.from({ length: Math.min(3, Math.floor(laps)) }, (_, i) => tag(`cl-y${i}`, `New Year ${i + 1}`, around(-(((i + 1) * (YEAR - 365) * BIG) / YEAR)), 14))];
  },
};
