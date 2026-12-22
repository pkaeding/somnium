/** Search over everything with a name. Pure, so it can be tested without a page. */
export interface Findable { name: string; kind: string; alt?: string; /** Lower sorts first among equal matches. */ rank: number }

const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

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
  return items
    .map((it) => ({ it, s: Math.min(score(it.name), score(it.alt) + 0.5) }))
    .filter((x) => x.s < 9)
    .sort((a, b) => a.s - b.s || a.it.rank - b.it.rank)
    .slice(0, limit)
    .map((x) => x.it);
}
