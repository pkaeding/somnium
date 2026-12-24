import { inSpan, SPANS, stamp, type Span } from '../core/oneyear';
import { kmToAu } from '../core/units';
import { sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import { onStage, STAGE_AT, STAGE_KM } from '../render/stage';
import type { App } from '../ui/app';
import type { SceneDef } from './types';

const R = 1.12;
let span: Span = SPANS[0];
let at = 0;
let running = true;
let last = 0;
/** Round the ring like a clock: the span starts and ends at the top. */
const spot = (part: number, r = R): Vec3 => [r * Math.sin(2 * Math.PI * part), r * Math.cos(2 * Math.PI * part), 0];
const partOf = (ago: number) => 1 - ago / span.years;
const ago = () => (1 - at) * span.years;
const big = (y: number): string => (y >= 1e9 ? `${(y / 1e9).toFixed(1)} billion years ago` : y >= 1e6 ? `${(y / 1e6).toFixed(y < 1e7 ? 1 : 0)} million years ago` : y >= 1000 ? `${(Math.round(y / 100) * 100).toLocaleString('en-US')} years ago` : y < 1 ? 'Today' : `${Math.round(y)} years ago`);
const list = () => inSpan(span);
const latest = () => [...list()].filter(([, a]) => a >= ago() * 0.9999).pop();
const TICKS = { year: 12, december: 31, day: 24, minute: 60 } as const;

export const oneyear: SceneDef = {
  id: 'all-of-time-in-a-year', q: null, title: 'All of time in one year', question: 'What if all of history were one year?',
  answer: [
    'Start the universe at the first stroke of 1 January, and let now be midnight on 31 December. Then the Sun and the Earth turn up only at the start of September. The dinosaurs die out on 30 December. All of written history fits into the last twelve seconds.',
    'This is called the Cosmic Calendar. The astronomer Carl Sagan made it famous in the 1970s. Each second stands for about 437 years, and a long human life lasts a fifth of a second.',
    'Go through the year, then step inward: December, the last day, the last minute.',
  ],
  setup(app) {
    span = SPANS[0]; at = 0; running = true; app.rate(0); app.options({ orbits: false, only: [], bodyNames: false, starNames: false, deepSky: false, limitMag: 4 });
    const L = app.engine.lines, arc = (from: number, to: number) => Array.from({ length: 181 }, (_, i) => onStage(spot(from + ((to - from) * i) / 180)));
    L.set('oy-ring', { space: 'world', color: '#8fb8ff', width: 1.4, alpha: 0.45, pts: () => arc(0, 1) });
    L.set('oy-done', { space: 'world', color: '#f0c15a', width: 3.4, alpha: 0.95, pts: () => (at > 0.001 ? arc(0, at) : []) });
    for (let i = 0; i < 60; i++) L.set(`oy-t${i}`, { space: 'world', color: '#8fb8ff', width: 1.2, alpha: 0.6, pts: () => (i < TICKS[span.id] ? [onStage(spot(i / TICKS[span.id], R)), onStage(spot(i / TICKS[span.id], R - (i ? 0.05 : 0.12)))] : []) });
  },
  views: SPANS.map((s) => ({ id: s.id, label: s.label, go: (a: App, i: boolean) => { span = s; at = 0; running = true; a.go({ mode: 'orbit', target: { kind: 'point', name: 'Here', pos: STAGE_AT, min: kmToAu(STAGE_KM) }, dist: kmToAu(STAGE_KM) * 8.4, yaw: -Math.PI / 2, pitch: 0, fov: 45 }, i); } })),
  controls: () => [
    { type: 'slider', id: 'at', label: 'Now it is', min: 0, max: 1, step: 0.001, get: () => at, set: (v) => { at = v; running = false; }, format: () => stamp(ago()) },
    { type: 'toggle', id: 'run', label: 'Let time run', get: () => running, set: (v) => { running = v; if (v && at >= 1) at = 0; } },
    { type: 'readout', id: 'real', label: 'Really, that was', value: () => big(ago()) },
    { type: 'readout', id: 'last', label: 'The latest thing to happen', value: () => { const e = latest(); return e ? `${e[0]}: ${stamp(e[1])}` : 'Nothing on our list yet'; } },
    { type: 'readout', id: 'all', label: 'On this ring', value: () => list().map(([n, a]) => `${n} (${stamp(a)})`).join('. ') },
    { type: 'readout', id: 'you', label: 'And you?', value: () => 'If you live to be 90, your whole life takes 0.2 seconds. It’s about the time of one blink' },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'The sums are exact, with the universe 13.79 billion years old. The dates of the events are the usual estimates. The oldest are the least sure: first life, for one, could be hundreds of millions of years off' },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last)); last = f.t; if (running && !app.engine.travelling) { at = Math.min(1, at + dt / 20); if (at >= 1) running = false; }
    const now = latest(); app.engine.marks.marks = [...list().map(([n, a]) => ({ pos: onStage(spot(partOf(a))), color: partOf(a) <= at + 1e-6 ? '#ffe08a' : '#5f7fb8', px: now?.[0] === n ? 34 : 16 })), { pos: onStage(spot(at)), color: '#ffffff', px: 22 }];
  },
  labels: (app, f): Label[] => {
    if (app.engine.travelling) return [];
    const tag = (key: string, text: string, p: Vec3, offset = 0): Label => ({ key, text, dir: sub(onStage(p), f.eye), kind: 'place', priority: 110, offset }), e = latest();
    const months = span.id === 'year' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => tag(`oy-${m}`, m, spot((i + 0.5) / 12, R * 1.2))) : [];
    return [...months, tag('oy-n', stamp(ago()).replace('to midnight', 'left'), [0, 0.12, 0]), ...(e ? [tag('oy-e', e[0], [0, -0.1, 0])] : [])];
  },
};
