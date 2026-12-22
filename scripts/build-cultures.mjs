// Builds public/data/cultures.json: star figures of eight peoples, from Stellarium's sky cultures (CC BY-SA).
// Run scripts/build-catalog.mjs first: figures point at stars by their place in that catalogue.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const AT = '2d80ce70984c14bba7da2d31a0f9b27e292861c9';
const PICK = { western: 'greek', chinese: 'chinese', indian: 'indian', hawaiian_starlines: 'hawaiian', maori: 'maori', boorong: 'boorong', sami: 'sami', tukano: 'tukano' };
mkdirSync('.cache/cultures', { recursive: true });

const split = (l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]);
const [head, ...rows] = readFileSync('.cache/hygdata_v41.csv', 'utf8').trim().split(/\r?\n/).map(split);
const col = (n) => head.indexOf(n);
const [ID, HIP, MAG, PROPER] = ['id', 'hip', 'mag', 'proper'].map(col);
// The same order as build-catalog.mjs.
const stars = rows.filter((r) => r[PROPER] !== 'Sol' && r[MAG] !== '').sort((a, b) => a[MAG] - b[MAG] || a[ID] - b[ID]);
const byHip = new Map(stars.map((r, i) => [+r[HIP], i]).filter(([h]) => h));

const tidy = (s) => (s ?? '').replace(/\s*\(.*\)/, '').replace(/[`’'](?=[A-Za-z])/g, (m, i, t) => (i === 0 || t[i - 1] === ' ' ? 'ʻ' : '’')).replace('kartiikeya', 'Kartikeya').trim();
const out = [];
let missing = 0;
for (const [dir, id] of Object.entries(PICK)) {
  const file = `.cache/cultures/${dir}.json`;
  if (!existsSync(file)) {
    const r = await fetch(`https://raw.githubusercontent.com/Stellarium/stellarium-skycultures/${AT}/${dir}/index.json`);
    if (!r.ok) throw new Error(`${dir}: ${r.status}`);
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  const figures = JSON.parse(readFileSync(file, 'utf8')).constellations.flatMap((c) => {
    // A few faint stars are missing from our catalogue; the line runs on to the next one.
    const lines = (c.lines ?? []).map((l) => l.filter((h) => typeof h === 'number').map((h) => byHip.get(h) ?? (missing++, -1)).filter((i) => i >= 0)).filter((l) => l.length);
    const n = c.common_name;
    const own = tidy([n.pronounce, n.native].filter(Boolean).join(' '));
    return lines.length ? [{ own, english: tidy(n.english), lines }] : [];
  });
  out.push({ id, figures });
  console.log(id, figures.length);
}
writeFileSync('public/data/cultures.json', JSON.stringify(out));
console.log('stars not in the catalogue:', missing);
