// Where our deliberate radio messages went, and nearby planets that might be mild.
// node scripts/build-radio.mjs <hygdata_v41.csv> <pscomppars.csv>
// The second file is a NASA Exoplanet Archive TAP query on pscomppars: sy_dist<40 and (pl_rade<1.9 or pl_bmasse<6).
import { readFileSync, writeFileSync } from 'node:fs';

const table = (path) => {
  const cells = (l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1]);
  const [head, ...rows] = readFileSync(path, 'utf8').trim().split(/\r?\n/);
  const names = cells(head);
  return rows.map((l) => Object.fromEntries(cells(l).map((v, i) => [names[i], v])));
};
const LY = 3.26156;
const [hyg, exo] = process.argv.slice(2).map(table);
// name, catalogue, number, year sent as a decimal, message. Dates: Wikipedia, List of interstellar radio messages.
const SENT = [
  ['Altair', 'hd', 187642, 1983.62, 'Message to Altair'], ['16 Cygni A', 'hd', 186408, 1999.39, 'Cosmic Call'], ['15 Sagittae', 'hd', 190406, 1999.49, 'Cosmic Call'],
  ['HD 178428', 'hd', 178428, 1999.49, 'Cosmic Call'], ['Gliese 777', 'hd', 190360, 1999.5, 'Cosmic Call'], ['HD 197076', 'hd', 197076, 2001.66, 'Teen Age Message'],
  ['47 Ursae Majoris', 'hd', 95128, 2001.67, 'Teen Age Message'], ['37 Geminorum', 'hd', 50692, 2001.67, 'Teen Age Message'], ['HD 126053', 'hd', 126053, 2001.67, 'Teen Age Message'],
  ['HD 76151', 'hd', 76151, 2001.68, 'Teen Age Message'], ['HD 193664', 'hd', 193664, 2001.68, 'Teen Age Message'], ['Gliese 49', 'hip', 4872, 2003.51, 'Cosmic Call 2'],
  ['Gliese 208', 'hip', 26335, 2003.51, 'Cosmic Call 2'], ['55 Cancri', 'hd', 75732, 2003.51, 'Cosmic Call 2'], ['HD 10307', 'hd', 10307, 2003.51, 'Cosmic Call 2'],
  ['Polaris', 'hip', 11767, 2008.09, 'Across the Universe'], ['Gliese 581', 'hip', 74995, 2008.77, 'A Message From Earth'], ['Kappa¹ Ceti', 'hd', 20630, 2009.86, 'RuBisCo Stars'],
  ['Luyten’s Star', 'hip', 36208, 2017.79, 'Sónar Calling'],
];
const n = (x, d) => Number(Number(x).toFixed(d));
const messages = SENT.map(([name, cat, id, sent, message]) => {
  const s = hyg.find((r) => r[cat] === String(id));
  if (!s) throw new Error(`no ${name}`);
  return [name, n(s.ra * 15, 4), n(s.dec, 4), n(s.dist * LY, 1), sent, message];
});
// The Arecibo message to the star cluster M13, from src/data/deepsky.ts.
messages.unshift(['M13', 250.4218, 36.4599, 23200, 1974.88, 'Arecibo message']);
const mild = exo.filter((p) => p.pl_insol && +p.pl_insol >= 0.25 && +p.pl_insol <= 1.7 && +p.pl_rade <= 1.7 && p.pl_controv_flag === '0');
const best = new Map();
for (const p of mild) {
  const off = (x) => Math.abs(Math.log(+x.pl_insol));
  const had = best.get(p.hostname);
  if (!had || off(p) < off(had)) best.set(p.hostname, p);
}
// The archive has a few wrong distances. Where the star catalogue knows the same star and disagrees badly, trust the catalogue. Small differences go to the archive, which is newer.
const sure = (p) => {
  const near = hyg.filter((s) => Math.abs(s.dec - p.dec) < 0.06 && Math.abs(s.ra * 15 - p.ra) * Math.cos((p.dec * Math.PI) / 180) < 0.06 && +s.dist < 60);
  const s = near.sort((a, b) => Math.abs(a.dist - p.sy_dist) - Math.abs(b.dist - p.sy_dist))[0];
  if (!s || Math.abs(s.dist / p.sy_dist - 1) < 0.25) return +p.sy_dist;
  console.log(`${p.pl_name}: archive ${p.sy_dist} pc, catalogue ${s.dist} pc; using the catalogue`);
  return +s.dist;
};
const worlds = [...best.values()]
  .map((p) => [p.pl_name.replace("'", '’').replace('Proxima Cen b', 'Proxima b').replace('GJ 273 b', 'Luyten b').replace('Gl 725 B c', 'Gliese 725 B c'), n(p.ra, 4), n(p.dec, 4), n(sure(p) * LY, 1), n(p.pl_insol, 2), mild.filter((q) => q.hostname === p.hostname).length]).sort((a, b) => a[3] - b[3]);
const lines = (rows) => rows.map((r) => `  ${JSON.stringify(r)},`).join('\n');
writeFileSync('src/data/radio.ts', `/** Made by scripts/build-radio.mjs. */
/** Messages sent on purpose: [target, right ascension, declination, light-years, year sent, message]. */
export const MESSAGES: readonly (readonly [string, number, number, number, number, string])[] = [
${lines(messages)}
];
/**
 * One planet for each nearby star with a world probably small enough to be rocky and getting between a quarter
 * and 1.7 times Earth's sunlight: [planet, right ascension, declination, light-years, sunlight against Earth's, how many such planets].
 */
export const WORLDS: readonly (readonly [string, number, number, number, number, number])[] = [
${lines(worlds)}
];
`);
