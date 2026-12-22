import source from '../../docs/CREDITS.md?raw';
import { blocks, type Span } from '../core/markdown';
import { el } from './controls';

const inline = (list: Span[]): Node[] => list.map((s) => {
  if (s.href) return el('a', { href: s.href, target: '_blank', rel: 'noopener' }, s.text);
  return s.code ? el('code', {}, s.text) : document.createTextNode(s.text);
});
/** Everything in docs/CREDITS.md, so the page and the repository can never disagree. */
export function buildCredits(): Node[] {
  return blocks(source).map((b, i) => {
    if (b.kind === 'table') {
      const [head, ...rows] = b.rows;
      return el('dl', {}, ...rows.flatMap((r) => [el('dt', {}, ...inline(r[0]!)), ...r.slice(1).map((c, k) => el('dd', {}, document.createTextNode(`${head![k + 1]![0]!.text}: `), ...inline(c)))]));
    }
    if (b.kind === 'heading') return el(i === 0 ? 'h2' : 'h3', {}, ...inline(b.spans));
    if (b.kind === 'item') { const p = el('p', { class: 'item' }, ...inline(b.spans)); p.style.marginLeft = `${b.depth * 16 + 14}px`; return p; }
    return el('p', {}, ...inline(b.spans));
  });
}
