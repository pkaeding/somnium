import { position } from '../core/ephemeris';
import { FIRST, FROM, left, lost, moment, PEAK, recorded, ring, sound, STRETCH, TO, total, touching, turns, wave, type Pair } from '../core/ripples';
import { kmToAu } from '../core/units';
import { add, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import { RIPPLES_AT, sheet } from '../render/ripples';
import type { App } from '../ui/app';
import { play, RATE } from '../ui/play';
import { drawRecord } from '../ui/record';
import type { SceneDef } from './types';

/** Seconds of watching for one run. */
const RUN = 22;
/** How strongly the stretching of space round Earth is drawn: this much for each part in 10^21. */
const SHOWN = 0.14;
let pair: Pair = { ...FIRST };
let along = 0;
let playing = true;
let last = 0;
let drawn = '';

const isFirst = () => pair.a === FIRST.a && pair.b === FIRST.b;
const begin = () => -(left(pair, touching(pair) * 3.7) - left(pair, touching(pair)));
const finish = () => Math.max(ring(pair).fade * 6, (sheet(pair) / 299792.458) * 1.1);
const timeNow = () => begin() + along * (finish() - begin());
const heardNow = () => FROM + along * (TO - FROM);
const slower = (span: number) => Number((RUN / span).toPrecision(1)).toLocaleString('en-US');
const num = (v: number, d = 2) => Number(v.toPrecision(d)).toLocaleString('en-US');

function chart(app: App): void {
  if (app.viewId === 'earth') {
    const say = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
    app.chart({ title: 'The real recording, 14 September 2015', alt: 'Three wavy lines over a fifth of a second: the signals at Hanford and Livingston, and the calculated wave. All three rise together in speed and size, then stop', height: 250, lift: true, draw: (c) => drawRecord(c, {
      from: FROM, to: TO, cursor: heardNow(), ticks: [0.26, 0.31, 0.36, 0.41, 0.46], tick: (t) => `${((t - PEAK) * 1000).toFixed(0)} ms`, rows: [
        { name: 'Hanford, Washington', color: '#ff9d6c', value: recorded.hanford, say, range: [-1.4, 1.4] },
        { name: 'Livingston, Louisiana', color: '#8fc7ff', value: recorded.livingston, say, range: [-1.4, 1.4] },
        { name: 'Calculated for two black holes', color: '#cfd6e6', value: recorded.fitted, say, range: [-1.4, 1.4] }] }) });
    return;
  }
  const [a, b] = [begin(), finish()];
  app.chart({ title: 'The last moments', alt: 'The ripples grow taller and closer together until the holes meet, then die away', height: 180, lift: true, draw: (c) => drawRecord(c, {
    from: a, to: b, cursor: timeNow(), ticks: [a, 0], tick: (t) => (t ? `${num(-t * 1000)} ms before` : 'they meet'), rows: [
      { name: 'Ripples', color: '#f0c15a', value: (t) => wave(pair, t), say: () => `${moment(pair, timeNow()).hz.toFixed(0)} a second`, range: [-1.1, 1.1] },
      { name: 'Distance apart', color: '#8fc7ff', value: (t) => moment(pair, t).km, say: (v) => (v ? `${num(v, 3)} km` : 'one hole') }] }) });
}
function set(app: App, p: Pair): void { pair = p; along = 0; if (app.viewId !== 'merge') app.showView('merge'); else app.refreshView(); }

export const ripples: SceneDef = {
  id: 'ripples', q: null, title: 'Ripples in space', question: 'What happens when two black holes collide?',
  answer: [
    'Space itself shakes. As two black holes circle each other they send out ripples, called gravitational waves, that stretch and squeeze everything they pass through. The ripples carry energy away, so the holes sink closer, circle faster, and at last become one.',
    'Einstein worked out in 1916 that this should happen, and thought it might never be seen. On 14 September 2015 two detectors in the United States, together called LIGO, both twitched in the same way within a hundredth of a second. The ripples had been travelling for over a billion years.',
    'For a moment, that collision gave off more power than all the stars in the visible universe put together. About three Suns’ worth of matter became ripples. No light came from it that anyone could be sure of.',
    'By the time they reached us, the ripples changed the length of a detector’s 4 km arm by about a four-hundredth of the width of a proton. Hundreds have been caught since.',
  ],
  setup(app) {
    pair = { ...FIRST }; along = 0; playing = true; drawn = '';
    app.rate(0);
    const e = app.engine, r0 = kmToAu(BODY.earth.radiusKm);
    const stretched = (r: number) => () => {
      if (app.viewId !== 'earth') return [];
      const h = (recorded.fitted(heardNow()) ?? 0) * SHOWN, c = position('earth', e.clock.ms);
      return Array.from({ length: 97 }, (_, i): Vec3 => add(c, [Math.cos(i * Math.PI / 48) * r * r0 * (1 + h), Math.sin(i * Math.PI / 48) * r * r0 * (1 - h), 0]));
    };
    for (const r of [1.25, 1.6, 1.95]) e.lines.set(`ring-${r}`, { space: 'world', color: '#f0c15a', width: 2, alpha: 0.95 - (r - 1.25) * 0.5, pts: stretched(r) });
  },
  views: [
    { id: 'merge', label: 'The collision', go: (a, i) => {
      a.engine.ripples.pair = pair; a.engine.ripples.time = timeNow();
      a.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, deepSky: false, enlarge: 1, only: [] });
      const u = kmToAu(sheet(pair));
      a.go({ mode: 'orbit', target: { kind: 'point', name: 'Where they meet', pos: RIPPLES_AT, min: u * 0.05 }, dist: u * 1.15 * (a.engine.width < a.engine.height ? 1.5 : 1), yaw: 0.4, pitch: 0.62, fov: 50 }, i);
      drawn = ''; chart(a);
    } },
    { id: 'earth', label: 'What reached us', go: (a, i) => {
      a.engine.ripples.pair = null;
      a.options({ orbits: false, bodyNames: false, starNames: false, constellations: false, deepSky: false, enlarge: 1, only: ['earth', 'sun'] });
      a.go({ mode: 'orbit', target: { kind: 'body', id: 'earth' }, dist: kmToAu(BODY.earth.radiusKm) * 8.5, yaw: -Math.PI / 2, pitch: 0, fov: 40 }, i);
      drawn = ''; chart(a);
    } },
  ],
  controls: (app) => [
    { type: 'buttons', id: 'listen', label: 'Listen', actions: [
      { id: 'real', label: 'The real signal', run: () => play(sound(recorded.hanford, FROM, TO, 1, RATE)) },
      { id: 'high', label: 'The same, four times higher', run: () => play(sound(recorded.hanford, FROM, TO, 4, RATE)) },
      { id: 'yours', label: 'The pair you chose', run: () => play(sound((t) => wave(pair, t * STRETCH), begin() / STRETCH, finish() / STRETCH, 1, RATE)) },
    ] },
    { type: 'readout', id: 'hear', label: 'What to listen for', value: () => 'A low thump that rises at the end. It lasts a fifth of a second and is too deep for small speakers, so try headphones, or the higher version' },
    { type: 'slider', id: 'a', label: 'First black hole', min: 5, max: 80, step: 0.1, get: () => pair.a, set: (v) => set(app, { ...pair, a: v }), format: (v) => `${v.toFixed(0)} Suns` },
    { type: 'slider', id: 'b', label: 'Second black hole', min: 5, max: 80, step: 0.1, get: () => pair.b, set: (v) => set(app, { ...pair, b: v }), format: (v) => `${v.toFixed(0)} Suns` },
    { type: 'buttons', id: 'back', label: '', actions: [{ id: 'first', label: 'Back to the 2015 pair', run: () => set(app, { ...FIRST }) }] },
    { type: 'readout', id: 'state', label: 'Right now', value: () => {
      if (app.viewId === 'earth') { const h = recorded.fitted(heardNow()) ?? 0; return `Space at Earth is ${Math.abs(h) < 0.05 ? 'almost still' : `${h > 0 ? 'wider and shorter' : 'narrower and taller'} by ${Math.abs(h).toFixed(1)} parts in a thousand billion billion`}`; }
      const t = timeNow(), m = moment(pair, t);
      return t < 0 ? `${num(m.km, 3)} km apart, going round ${turns(pair, m.km).toFixed(0)} times a second` : 'One hole, ringing like a struck bell and falling silent';
    } },
    { type: 'readout', id: 'lost', label: 'Turned into ripples', value: () => `${lost(pair).toFixed(1)} Suns’ worth of matter, leaving one hole of ${(total(pair) - lost(pair)).toFixed(0)} Suns${isFirst() ? '. This is the pair heard in 2015' : ''}` },
    { type: 'readout', id: 'note', label: 'Last note', value: () => `${(ring(pair).hz / STRETCH).toFixed(0)} ripples a second as heard here. Heavier pairs sound deeper` },
    { type: 'slider', id: 'along', label: 'Time', min: 0, max: 1, step: 0.001, get: () => along, set: (v) => { along = v; playing = false; }, format: () => { const t = app.viewId === 'earth' ? heardNow() - PEAK : timeNow(); return `${Math.abs(t * 1000).toFixed(0)} ms ${t < 0 ? 'before' : 'after'}`; } },
    { type: 'toggle', id: 'run', label: 'Keep it moving', get: () => playing, set: (v) => { playing = v; } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => (app.viewId === 'earth'
      ? `The recording is real, about ${slower(TO - FROM)} times slower here. The rings show the stretching of space some hundred billion billion times too strongly`
      : `The holes, their distance and the spacing of the ripples are to scale, about ${slower(finish() - begin())} times slower than life. The height of the sheet is only a way to show stretching. The path is a simple calculation that is roughest in the last moments`) },
  ],
  tick(app, f) {
    const dt = Math.min(0.1, Math.max(0, f.t - last));
    last = f.t;
    // Hold for a moment at the end before going round again.
    if (playing) along = along >= 1 ? 0 : Math.min(1, along + dt / RUN);
    app.engine.ripples.time = timeNow();
    const key = `${app.viewId}|${pair.a}|${pair.b}|${Math.round(along * 300)}`;
    if (key !== drawn) { drawn = key; chart(app); }
  },
};
