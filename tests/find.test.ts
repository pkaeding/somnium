import { describe, expect, it } from 'vitest';
import { find } from '../src/core/find';
import { NICKNAMES } from '../src/data/nicknames';
import { SCENES } from '../src/scenes';
const all = SCENES.map((s) => ({ id: s.id, name: s.title, alt: s.question, also: NICKNAMES[s.id], text: [...s.answer, ...s.views.map((v) => v.label)].join(' '), kind: 'question', rank: 50 }));
const got = (q: string) => find(all, q).map((x) => x.id);
describe('finding a question', () => {
  it('knows the words people use', () => {
    const want: Record<string, string> = { neutrino: 'ghost-particles', webb: 'where-to-park-a-telescope', einstein: 'light-bent-into-rings', oumuamua: 'visitors-from-other-stars', aliens: 'how-many-neighbours', 'big bang': 'oldest-light', supernova: 'life', gps: 'how-spacecraft-steer', weightless: 'why-astronauts-float', 'age of universe': 'expansion', newton: 'why-astronauts-float', orion: 'why-stars-have-colours', 'color of stars': 'why-stars-have-colours', 'shooting stars': 'perseids', iss: 'satellites', 'space station': 'why-astronauts-float', 'global warming': 'why-venus-is-so-hot', neptune: 'finding-a-hidden-planet', goldilocks: 'where-water-stays-wet', aurora: 'aurora', 'milky way': 'milky-way-band', voyager: 'voyager', 'blood moon': 'lunar-eclipse', 'dark side of the moon': 'moon-face', 'why is venus hot': 'why-venus-is-so-hot', 'hot venus': 'why-venus-is-so-hot' };
    const missed = Object.entries(want).filter(([q, id]) => !got(q).slice(0, 5).includes(id)).map(([q]) => `${q}: ${got(q).join(' ') || 'nothing'}`);
    expect(missed).toEqual([]);
  });
  it('still puts names first', () => { expect(got('tides')[0]).toBe('tides'); expect(got('comet')[0]).toBe('comets'); expect(got('leap years')[0]).toBe('why-leap-years'); });
  it('finds nothing in nonsense, or in words that say nothing', () => { expect(got('qqqq')).toEqual([]); expect(got('zebra moon')).toEqual([]); });
  it('has nicknames only for scenes that exist', () => { const ids = new Set(SCENES.map((s) => s.id)); expect(Object.keys(NICKNAMES).filter((k) => !ids.has(k))).toEqual([]); });
});
