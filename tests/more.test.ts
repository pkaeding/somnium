import { describe, expect, it } from 'vitest';
import { more, RAW } from '../src/data/more';
import { SCENES } from '../src/scenes';
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
describe('words to know and links', () => {
  it('has an entry for every question, and none left over', () => { expect(Object.keys(RAW).sort()).toEqual(SCENES.map((s) => s.id).sort()); });
  it('gives each at least three words, with a meaning, and two links', () => {
    for (const s of SCENES) {
      const { words, links } = more(s.id); expect(words.length, s.id).toBeGreaterThanOrEqual(3); expect(links.length, s.id).toBeGreaterThanOrEqual(2);
      for (const w of words) { expect(w.term.length, s.id).toBeGreaterThan(1); expect(w.term.length, `${s.id}: ${w.term}`).toBeLessThan(62); expect(w.meaning, `${s.id}: ${w.term}`).toMatch(/^[^a-z].{12,}[.?!”]$/); }
      expect(new Set(words.map((w) => w.term)).size).toBe(words.length); expect(new Set(links.map((l) => l.href)).size, s.id).toBe(links.length);
      for (const l of links) { expect(() => new URL(l.href)).not.toThrow(); expect(l.href, s.id).toMatch(/^https:\/\/[^\s"]+$/); expect(l.label.trim(), s.id).not.toBe(''); }
    }
  });
  it('names the thing in the main text too, not only in the list', () => {
    const must: Record<string, string> = {
      chicxulub: 'Chicxulub', 'orbital-planes': 'orbital plane', parallax: 'parallax', 'where-to-park-a-telescope': 'Lagrange point', 'dark-night': 'Olbers', 'how-many-neighbours': 'Drake equation', 'ice-ages': 'Milankovitch',
      'stars-that-beat': 'Cepheid', 'why-the-sun-shines': 'fusion', slingshot: 'gravity assist', 'moon-face': 'tidal locking', 'edge-of-space': 'Kármán line', 'why-venus-is-so-hot': 'greenhouse effect', 'where-water-stays-wet': 'habitable zone',
      'oldest-light': 'cosmic microwave background', ripples: 'gravitational wave', 'visitors-from-other-stars': 'Oumuamua', 'could-we-reach-the-stars': 'time dilation', 'solar-eclipse': 'umbra', 'why-galaxies-have-arms': 'density wave',
      retrograde: 'retrograde', 'pole-star': 'precession', aurora: 'aurora', 'black-hole': 'event horizon', 'saturns-rings': 'Roche limit', 'the-star-that-winks': 'eclipsing binary', 'solar-storms': 'coronal mass ejection', 'big-moon': 'Moon illusion',
    };
    for (const [id, w] of Object.entries(must)) expect(plain(SCENES.find((s) => s.id === id)!.answer.join(' ')), id).toContain(plain(w));
    expect(SCENES.find((s) => s.id === 'orbital-planes')!.answer.join(' ')).toContain('invariable plane');
  });
});
