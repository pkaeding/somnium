// Do the "Find out more" links still answer? Run by hand: npm run links. It asks the network, so it is not part of the tests.
import { more, RAW } from '../src/data/more.ts';

const AGENT = { 'User-Agent': 'Mozilla/5.0 (link checker)' };
const all = new Map();
for (const id of Object.keys(RAW)) for (const l of more(id).links) all.set(l.href, [...(all.get(l.href) ?? []), id]);
const urls = [...all.keys()], bad = [];

// Wikipedia answers fifty titles at a time: gone, moved, or only a list of meanings.
const wiki = urls.filter((u) => u.startsWith('https://en.wikipedia.org/wiki/'));
for (let i = 0; i < wiki.length; i += 50) {
  const titles = wiki.slice(i, i + 50).map((u) => decodeURIComponent(u.slice(30)));
  const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageprops', ppprop: 'disambiguation', titles: titles.join('|') });
  const r = (await (await fetch(`https://en.wikipedia.org/w/api.php?${q}`, { headers: AGENT })).json()).query;
  for (const p of r.pages) if (p.missing || p.invalid) bad.push(`missing article: ${p.title}`); else if (p.pageprops) bad.push(`only a list of meanings: ${p.title}`);
  for (const m of r.redirects ?? []) console.log(`moved: ${m.from} -> ${m.to}${m.tofragment ? `#${m.tofragment}` : ''}`);
}
const rest = urls.filter((u) => !wiki.includes(u));
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < rest.length) {
    const u = rest[next++];
    try {
      const r = await fetch(u, { headers: AGENT, signal: AbortSignal.timeout(25000) }), t = r.ok ? /<title[^>]*>([^<]*)/i.exec(await r.text())?.[1].trim().replace(/\s+/g, ' ').slice(0, 80) : '';
      if (r.ok) console.log(`ok ${u} | ${t}`); else if (r.status === 403) console.log(`refuses scripts, look by hand: ${u}`); else bad.push(`${r.status} ${u}`);
    } catch (e) { bad.push(`${e.cause?.code ?? e.name} ${u}`); }
  }
}));
console.log(`${urls.length} links`); for (const b of bad) console.log(`BAD ${b}`);
process.exitCode = bad.length ? 1 : 0;
