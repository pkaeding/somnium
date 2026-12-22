import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bestNight, members, middle, sharing, type Figure } from '../src/core/cultures';
import { sunAltitude } from '../src/core/search';
import { CULTURES, PATTERNS } from '../src/data/cultures';
import { loadCatalog } from './helpers';

const { catalog, find } = loadCatalog();
const data = new Map((JSON.parse(readFileSync('public/data/cultures.json', 'utf8')) as { id: string; figures: Figure[] }[]).map((c) => [c.id, c.figures]));
const seen = (who: string, pattern: string) => sharing(catalog, data.get(who)!, PATTERNS.find((p) => p.id === pattern)!).map((i) => data.get(who)![i]!.english);

describe('other people’s skies', () => {
  it('has figures for every culture, all pointing at real stars', () => {
    for (const c of CULTURES) {
      const f = data.get(c.id)!;
      expect(f.length, c.id).toBeGreaterThan(5);
      for (const x of f) { expect(x.english || x.own).not.toBe(''); for (const i of members(x)) expect(i).toBeLessThan(catalog.position.length / 3); }
      expect(f.some((x) => x.english === c.face), `${c.id}: ${c.face}`).toBe(true);
    }
  });
  it('joins the right stars: Orion holds Rigel, the elk holds Capella, the fish hook holds Antares', () => {
    const has = (who: string, name: string, star: string) => expect(members(data.get(who)!.find((f) => f.english === name)!), name).toContain(find(star));
    has('greek', 'Hunter', 'Rigel'); has('sami', 'Sarva the Elk', 'Capella'); has('hawaiian', 'The Chief’s Fishline', 'Antares'); has('boorong', 'Wedge tailed eagle', 'Sirius');
  });
  it('finds what each people made of the same stars', () => {
    expect(seen('greek', 'belt')).toEqual(['Hunter']); expect(seen('hawaiian', 'belt')).toEqual(['The Cat’s Cradle']);
    expect(seen('tukano', 'belt')).toEqual(['Adze Handle']); expect(seen('sami', 'dipper')[0]).toContain('Bow and Arrow');
    expect(seen('chinese', 'dipper')).toEqual(['Northern Dipper']); expect(seen('boorong', 'pleiades')).toEqual(['Girls']);
    expect(seen('sami', 'cross')).toEqual([]);
  });
  it('picks a dark evening with the figure well up', () => {
    for (const c of CULTURES) {
      const b = bestNight(2026, c.lat, c.lon, middle(catalog, data.get(c.id)!.find((f) => f.english === c.face)!));
      expect(b.alt, c.id).toBeGreaterThan(30); expect(b.alt, c.id).toBeLessThan(80);
      expect(sunAltitude('earth', c.lat, c.lon, b.ms), c.id).toBeLessThan(-14);
    }
  });
});
