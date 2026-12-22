import { FIRST, LOUDNESS, messages, reach, starsWithin, worlds, yearOf } from '../core/radio';
import { AU_PER_LY, LY_PER_PC } from '../core/units';
import { scale, sub, type Vec3 } from '../core/vec';
import type { Label } from '../render/labels';
import type { Mark } from '../render/marks';
import type { App } from '../ui/app';
import { CENTRE, gal } from './galaxy';
import type { SceneDef } from './types';

const SUN = { kind: 'body' as const, id: 'sun' as const };
const START = 1930, END = 2045;
let year = START;
let running = true;
let planets = true;
let letters = false;

const now = (app: App): number => yearOf(app.today);
const from = (ly: number, dir: Vec3): Vec3 => scale(dir, ly * AU_PER_LY);
/** Messages on their way or delivered. A beam keeps going after it passes its target. */
const beams = () => messages.filter((m) => m.sent <= year);
const put = (app: App): void => {
  const r = reach(FIRST, year);
  const close = app.viewId !== 'galaxy';
  app.engine.neighbourhood.shellPc = close ? r / LY_PER_PC : 0;
  const marks: Mark[] = [];
  if (close && planets && !letters) for (const w of worlds) marks.push({ pos: w.pos, color: w.ly <= r ? '#7fe3a1' : '#7f93b3', px: w.ly <= r ? 17 : 13, alpha: w.ly <= r ? 1 : 0.6, ring: true });
  if (close && letters) for (const m of messages) {
    const at = reach(m.sent, year);
    if (m.ly < 200) marks.push({ pos: from(m.ly, m.dir), color: '#8fd0ff', px: 14, alpha: m.sent <= year ? 0.9 : 0.25 });
    if (m.sent <= year) marks.push({ pos: from(at, m.dir), color: '#ff9e61', px: 18 });
  }
  if (!close) marks.push({ pos: [0, 0, 0], color: '#f0c15a', px: 26, ring: true });
  app.engine.marks.marks = marks;
};
const near = (showLetters: boolean) => (a: App, instant: boolean): void => {
  letters = showLetters;
  a.engine.neighbourhood.visible = true;
  // Each opens at its own beginning and plays up to today.
  year = showLetters ? 1974 : START;
  running = true;
  put(a);
  a.go(gal(SUN, showLetters ? 230 : 350, 205, 24), instant);
};
const text = (n: number): string => (n < 100 ? String(Math.round(n)) : Number(n.toPrecision(2)).toLocaleString('en-US'));

export const radio: SceneDef = {
  id: 'radio', q: null, group: 'Space and life on Earth', title: 'Is anybody out there?', question: 'Could anyone out there hear us?',
  answer: [
    'Only our nearest neighbours, and only if they listen very hard. Television and radar began to leak into space in the 1930s. The oldest of those signals has now gone about 90 light-years and passed more than 6,000 stars.',
    'That sounds a lot. In the galaxy it is a speck: only one star in about 30 million has been reached.',
    'The signals also grow faint. With radio telescopes like ours, phone masts could be noticed from only about 4 light-years, which is not quite as far as the nearest star. Airport radar would carry about 200, and the most powerful radar beam we ever sent would carry thousands, for anyone it happened to sweep over.',
    'We have also sent letters, aimed at particular stars. A few have arrived. Nobody has answered, and nobody knows whether there is anyone to answer. Life needs more than the right warmth, and we have found it on one world so far.',
  ],
  setup(app) {
    year = START; running = true; planets = true; letters = false;
    app.rate(0);
    app.options({ orbits: false, bodyNames: false, starNames: false, deepSky: false });
    app.engine.neighbourhood.limitMag = 6.5;
    messages.forEach((m, i) => app.engine.lines.set(`beam-${i}`, { space: 'world', color: '#ff9e61', width: 1.6, alpha: 0.75, trail: true,
      pts: () => (app.viewId === 'letters' && m.sent <= year ? [[0, 0, 0], from(reach(m.sent, year), m.dir)] : []) }));
  },
  views: [
    { id: 'bubble', label: 'Our radio bubble', go: near(false) },
    { id: 'letters', label: 'Letters to the stars', go: near(true) },
    { id: 'galaxy', label: 'In the whole galaxy', go: (a, i) => { a.engine.neighbourhood.visible = false; letters = false; if (year < FIRST) year = now(a); running = false; put(a); a.go(gal(CENTRE, 88000, 165, 52), i); } },
  ],
  controls: (app) => [
    { type: 'slider', id: 'year', label: 'Year', min: START, max: END, step: 0.25, get: () => year, set: (v) => { running = false; year = v; if (app.viewId === 'galaxy') app.showView('letters'); put(app); }, format: (v) => `${Math.floor(v)}${v > now(app) + 0.25 ? ' (still to come)' : ''}` },
    { type: 'toggle', id: 'play', label: 'Play', get: () => running, set: (v) => { if (app.viewId === 'galaxy') app.showView('letters'); if (v && year >= END) year = START; running = v; } },
    { type: 'readout', id: 'far', label: 'The first television signals', value: () => (year < FIRST ? 'Not sent yet' : `${Math.round(reach(FIRST, year))} light-years out in every direction`) },
    { type: 'readout', id: 'stars', label: 'Stars they have passed', value: () => { const n = starsWithin(reach(FIRST, year)); return n < 1 ? 'None yet' : `About ${text(n)}`; } },
    { type: 'readout', id: 'worlds', label: 'Known worlds that might be mild', value: () => { const hit = worlds.filter((w) => w.heard <= year), last = hit[hit.length - 1]; return last ? `${hit.length} of ${worlds.length} systems reached. Latest: ${last.name}` : `None of ${worlds.length} systems reached yet`; } },
    { type: 'readout', id: 'mail', label: 'Letters', value: () => { const s = beams(), got = s.filter((m) => m.arrives <= year), next = s.filter((m) => m.arrives > year).sort((a, b) => a.arrives - b.arrives)[0]; return s.length ? `${s.length} of the ones shown sent, ${got.length} arrived${next ? `. Next: ${next.target}, about ${Math.floor(next.arrives)}` : ''}` : 'None sent yet'; } },
    { type: 'readout', id: 'loud', label: 'How far our signals could be noticed', value: () => LOUDNESS.map((l) => `${l.name}: ${l.ly.toLocaleString('en-US')} light-years`).join('. ') },
    { type: 'toggle', id: 'planets', label: 'Ring the worlds that might be mild', get: () => planets, set: (v) => { planets = v; put(app); } },
    { type: 'readout', id: 'truth', label: 'How true is it', value: () => 'Places and dates are real. “Might be mild” means only this: probably small enough to be rocky, and getting between a quarter and 1.7 times our sunlight. Nobody knows if any has air or water, and more are found every year. Only stars bright enough to see from Earth are drawn. The noticing distances suppose a listener with equipment like ours' },
  ],
  labels(app, f) {
    if (app.engine.travelling) return [];
    if (app.viewId === 'galaxy') return [{ key: 'speck', text: 'Everything we have ever sent is inside this ring', dir: scale(f.eye, -1), kind: 'place', priority: 99, offset: 20 }];
    const r = reach(FIRST, year);
    const at = (key: string, words: string, pos: Vec3, priority: number, offset = 11): Label => ({ key, text: words, dir: sub(pos, f.eye), kind: 'place', priority, offset });
    const out: Label[] = [];
    if (planets && !letters) for (const w of worlds) if (w.ly <= r) out.push(at(`w-${w.name}`, w.name, w.pos, year - w.heard < 4 ? 92 : 80 - w.ly / 10));
    if (letters) for (const m of beams()) {
      if (m.ly > 200) out.push(at(`m-${m.target}`, `To ${m.target}: arrives ${text(m.arrives)}`, from(reach(m.sent, year), m.dir), 90));
      else out.push(at(`m-${m.target}`, m.arrives <= year ? `${m.target}: arrived ${Math.floor(m.arrives)}` : `${m.target}, ${Math.floor(m.arrives)}`, from(m.ly, m.dir), m.arrives <= year ? 91 : 80 - m.ly / 10,
        // Next door at this scale: keep clear of the Sun's name.
        m.ly < 30 ? -32 : 11));
    }
    return out;
  },
  tick(app, f) {
    if (!running || app.engine.travelling || app.viewId === 'galaxy') return;
    const stop = year < now(app) ? now(app) : END;
    year = Math.min(stop, year + f.dt * 4);
    if (year >= stop) running = false;
    put(app);
  },
};
