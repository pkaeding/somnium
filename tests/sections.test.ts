import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import { SCENES, SECTIONS } from '../src/scenes';

describe('the list of scenes', () => {
  it('has every scene once, with titles that fit on a line', () => {
    const ids = SCENES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SCENES.map((s) => s.q).filter((q) => q !== null).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    const written = fs.readdirSync('src/scenes').flatMap((f) => [...fs.readFileSync(`src/scenes/${f}`, 'utf8').matchAll(/^ {2}id: '([^']+)', q:/gm)].map((m) => m[1]!));
    expect(written.filter((id) => !ids.includes(id))).toEqual([]);
    for (const s of SCENES) expect(s.title.length, s.title).toBeLessThanOrEqual(26);
  });
  it('has sections of a size that is easy to scan', () => {
    for (const s of SECTIONS) { expect(s.scenes.length, s.name).toBeGreaterThan(3); expect(s.scenes.length, s.name).toBeLessThan(13); }
  });
});
