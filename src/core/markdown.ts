/** Just enough Markdown to show docs/CREDITS.md on the page. Pure: no DOM. */
export type Span = { text: string; href?: string; code?: boolean };
export type Block =
  | { kind: 'heading' | 'text'; spans: Span[] }
  | { kind: 'item'; depth: number; spans: Span[] }
  | { kind: 'table'; rows: Span[][][] };

export function spans(s: string): Span[] {
  const out: Span[] = [];
  let from = 0;
  // Link addresses may hold one level of brackets, as some DOIs do.
  for (const m of s.matchAll(/\[([^\]]+)\]\((https:\/\/(?:[^()\s]|\([^()\s]*\))+)\)|`([^`]+)`/g)) {
    if (m.index > from) out.push({ text: s.slice(from, m.index) });
    out.push(m[3] !== undefined ? { text: m[3], code: true } : { text: m[1]!, href: m[2]! });
    from = m.index + m[0].length;
  }
  if (from < s.length) out.push({ text: s.slice(from) });
  return out;
}
export function blocks(md: string): Block[] {
  const out: Block[] = [];
  let joined = false;
  for (const line of md.split('\n')) {
    const last = out[out.length - 1];
    const item = /^(\s*)- (.*)$/.exec(line);
    if (!line.trim()) { joined = false; continue; }
    if (line.startsWith('|')) {
      if (/^[|\s:-]+$/.test(line)) continue;
      const row = line.split('|').slice(1, -1).map((c) => spans(c.trim()));
      if (joined && last?.kind === 'table') last.rows.push(row); else out.push({ kind: 'table', rows: [row] });
    } else if (/^#+ /.test(line)) out.push({ kind: 'heading', spans: spans(line.replace(/^#+ /, '')) });
    else if (item) out.push({ kind: 'item', depth: item[1]!.length / 2, spans: spans(item[2]!) });
    else if (joined && last?.kind === 'text') last.spans.push({ text: ' ' }, ...spans(line.trim()));
    else out.push({ kind: 'text', spans: spans(line.trim()) });
    joined = true;
  }
  return out;
}
