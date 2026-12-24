/** Search over everything with a name. Pure, so it can be tested without a page. */
export interface Findable { name: string; kind: string; alt?: string; /** Other names for it. */ also?: string; /** Text it could be found by, if nothing better fits. */ text?: string; /** Lower sorts first among equal matches. */ rank: number }

const US: readonly [RegExp, string][] = [[/\bcolor/g, 'colour'], [/\bcenter/g, 'centre'], [/\bgray\b/g, 'grey'], [/\bneighbor/g, 'neighbour']];
const plain = (s: string): string => US.reduce((t, [a, b]) => t.replace(a, b), s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[ʻ’‘]/g, "'").toLowerCase());
const words = (s: string): string[] => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Words that say nothing about what is wanted. */
const SMALL = new Set('a an and are at be can did do does for from how i in is it me my of on or so that the there this to was we were what when where which who why will with would you'.split(' '));
/** A long word also fits without its ending: "rings" finds "ring". */
const stem = (w: string): string => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const known = new WeakMap<Findable, { names: string[]; also: string[]; text: string[] }>();

export function find<T extends Findable>(items: readonly T[], query: string, limit = 8): T[] {
  const q = plain(query.trim());
  if (!q) return [];
  const score = (s: string | undefined): number => {
    if (!s) return 9;
    const t = plain(s);
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if (t.split(/[\s'’-]+/).some((w) => w.startsWith(q))) return 2;
    return q.length > 2 && t.includes(q) ? 3 : 9;
  };
  const wanted = words(q).filter((w) => !SMALL.has(w)).map(stem);
  /** Every word that matters starts some word of the item, in any order. Better the nearer it is to the item's name. */
  const loose = (it: T): number => {
    if (!wanted.length || q.length < 3) return 9;
    let k = known.get(it); if (!k) known.set(it, (k = { names: words(`${it.name} ${it.alt ?? ''}`), also: words(it.also ?? ''), text: words(it.text ?? '') }));
    let far = 0; for (const w of wanted) { const at = [k.names, k.also, k.text].findIndex((l) => l.some((x) => x.startsWith(w))); if (at < 0) return 9; far = Math.max(far, at); }
    // Among texts, the one that says it most often is most likely about it.
    return 4 + far + (far === 2 ? 1 / (1 + k.text.filter((x) => wanted.some((w) => x.startsWith(w))).length) : 0);
  };
  return items
    .map((it) => ({ it, s: Math.min(score(it.name), score(it.alt) + 0.5, loose(it)) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s || a.it.rank - b.it.rank)
    .slice(0, limit)
    .map((x) => x.it);
}
