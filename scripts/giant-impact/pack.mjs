/**
 * Thin out a run of impact.c for the web page.
 *   node scripts/giant-impact/pack.mjs <out.bin> public/data/impact.bin
 * Leaves out balls that never come near the surface, and most of the moments.
 * Layout: uint32 balls, uint32 moments, float32 hours[], uint8 kind[] (1 iron, 2 from Theia), then for each
 * moment int16 xyz[] in thousandths of an Earth radius, and finally uint8 heat[] for each moment.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const [from, to] = process.argv.slice(2);
const b = readFileSync(from);
const N = b.readUInt32LE(0);
const kind = b.subarray(8, 8 + N);
const size = 4 + 16 * N;
const all = Array.from({ length: Math.floor((b.length - 8 - N) / size) }, (_, k) => 8 + N + k * size);
const hour = (o) => b.readFloatLE(o);
const picked = [];
for (const o of all) if (!picked.length || hour(o) - hour(picked.at(-1)) >= (hour(o) < 6 ? 0.16 : 0.64)) picked.push(o);
const at = (o, i, k) => b.readFloatLE(o + 4 + i * 16 + k * 4);
// Middle of the main body: start from the balls of Earth's own core.
const middle = (o) => {
  const m = [[], [], []];
  for (let i = 0; i < N; i++) if (kind[i] === 1) for (let k = 0; k < 3; k++) m[k].push(at(o, i, k));
  return m.map((a) => a.sort((x, y) => x - y)[a.length >> 1]);
};
const mids = picked.map(middle);
const keep = [];
for (let i = 0; i < N; i++) {
  let out = 0;
  picked.forEach((o, f) => { out = Math.max(out, Math.hypot(...[0, 1, 2].map((k) => at(o, i, k) - mids[f][k]))); });
  if (out > 0.62) keep.push(i);
}
const [n, F] = [keep.length, picked.length];
const pad = (n + 1) & ~1;
const out = Buffer.alloc(8 + 4 * F + pad + F * n * 6 + F * n);
out.writeUInt32LE(n, 0); out.writeUInt32LE(F, 4);
picked.forEach((o, f) => out.writeFloatLE(hour(o), 8 + 4 * f));
keep.forEach((i, j) => { out[8 + 4 * F + j] = kind[i]; });
let p = 8 + 4 * F + pad;
picked.forEach((o, f) => { for (const i of keep) for (let k = 0; k < 3; k++, p += 2) out.writeInt16LE(Math.max(-32000, Math.min(32000, Math.round((at(o, i, k) - mids[f][k]) * 1000))), p); });
for (const o of picked) for (const i of keep) out[p++] = Math.max(0, Math.min(255, Math.round(at(o, i, 3) * 12)));
writeFileSync(to, out);
console.log(`${n} of ${N} balls, ${F} moments, ${(out.length / 1e6).toFixed(1)} MB`);
