/**
 * Pack two published tables for the expanding universe scene.
 *   node scripts/build-galaxies.mjs <2mrs.tsv> <Pantheon+SH0ES.dat>
 * 2MRS: VizieR J/ApJS/199/26/table3, columns RAJ2000 DEJ2000 cz Ktmag CAT.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const [survey, novae] = process.argv.slice(2);
const DEG = Math.PI / 180;
const rows = readFileSync(survey, 'utf8').split('\n').filter((l) => /^\d/.test(l)).map((l) => l.split('\t'));
const out = [];
for (const [ra, dec, cz, k] of rows) {
  if (!cz.trim() || !k.trim()) continue;
  out.push([Number(ra), Number(dec), Number(cz), Number(k)]);
}
// 8 bytes each: right ascension and declination in 1/65535 of their range, speed in km/s, magnitude in thousandths.
const buf = Buffer.alloc(out.length * 8);
out.forEach(([ra, dec, cz, k], i) => {
  buf.writeUInt16LE(Math.round((ra / 360) * 65535), i * 8);
  buf.writeUInt16LE(Math.round(((dec + 90) / 180) * 65535), i * 8 + 2);
  buf.writeUInt16LE(Math.max(0, Math.min(65535, cz + 2000)), i * 8 + 4);
  buf.writeUInt16LE(Math.max(0, Math.round(k * 1000)), i * 8 + 6);
});
writeFileSync('public/data/galaxies.bin', buf);

const [head, ...lines] = readFileSync(novae, 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/));
const at = Object.fromEntries(head.map((h, i) => [h, i]));
const by = new Map();
for (const l of lines) {
  const z = Number(l[at.zCMB]);
  if (z < 0.003 || z > 0.075) continue;
  const name = l[at.CID];
  if (!by.has(name)) by.set(name, []);
  by.get(name).push([z, Number(l[at.MU_SH0ES])]);
}
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sn = [...by.values()].map((v) => {
  const z = mean(v.map((x) => x[0]));
  // Brightness fades by one more factor of (1 + z) than distance alone would give.
  return [(10 ** (mean(v.map((x) => x[1])) / 5 - 5) * 3.26156) / (1 + z), z * 299792.458];
}).sort((a, b) => a[0] - b[0]);
writeFileSync('src/data/supernovae.ts', `/**
 * Exploding stars used as distance markers: [million light-years, km/s away from us], one per explosion.
 * From Pantheon+ (Scolnic et al. 2022). Made by scripts/build-galaxies.mjs.
 */
export const SUPERNOVAE: readonly (readonly [number, number])[] = [
${sn.map(([d, v]) => `[${d.toFixed(1)},${v.toFixed(0)}]`).join(',').replace(/(.{1,150}),(?=\[)/g, '$1,\n')},
];
`);
console.log(out.length, 'galaxies', sn.length, 'supernovae');
