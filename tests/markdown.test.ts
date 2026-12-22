import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blocks, spans } from '../src/core/markdown';

const credits = blocks(readFileSync('docs/CREDITS.md', 'utf8'));
const all = credits.flatMap((b) => (b.kind === 'table' ? b.rows.flat(2) : b.spans));

describe('credits', () => {
  it('reads links, code and plain text', () => {
    expect(spans('a [b](https://x.org/1(2)3) `c`.')).toEqual([{ text: 'a ' }, { text: 'b', href: 'https://x.org/1(2)3' }, { text: ' ' }, { text: 'c', code: true }, { text: '.' }]);
    expect(spans('[b](javascript:alert(1))').some((s) => s.href)).toBe(false);
  });
  it('understands every line of the credits file', () => {
    expect(all.filter((s) => !s.code && /\]\(|`|^\||\*\*/.test(s.text)).map((s) => s.text)).toEqual([]);
    expect(all.filter((s) => s.href).length).toBeGreaterThan(40);
  });
  it('names the licences that ask to be named', () => {
    const text = all.map((s) => s.text).join('');
    for (const must of ['HYG database', 'Stellarium', 'Solar System Scope', 'Shao et al.', 'Merdith et al.', 'three.js authors', 'Don Cross', 'WITHOUT WARRANTY']) expect(text).toContain(must);
  });
});
describe('publishing', () => {
  it('uses no address that only works at the root of a site', () => {
    expect(readFileSync('vite.config.ts', 'utf8')).toContain("base: './'");
  });
});
