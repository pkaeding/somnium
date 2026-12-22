/**
 * Maps and records for the scenes about Earth's past. Sources are in docs/CREDITS.md.
 *   node scripts/old-earth/build.mjs <downloads> <repo root>
 * Wants, in <downloads>: ice.f32 and land.f32 (2048x1024 floats, south first, cut from the 21,000-year-ago maps),
 * coast0.json and coast66.json (GeoJSON), lr04.txt, epica.txt, gisp2.txt, la2004.asc.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
const [, , from, root] = process.argv;
const W = 2048, H = 1024, KM = 20015 / H;
const text = (n) => readFileSync(`${from}/${n}`, 'utf8');
const floats = (n) => { const b = readFileSync(`${from}/${n}`); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const flip = (a) => { const o = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) o[j * W + i] = a[(H - 1 - j) * W + i] > 0.5 ? 1 : 0; return o; };

function png(file, w, h, channels) {
  const n = channels.length, raw = Buffer.alloc(h * (w * n + 1));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < n; c++) raw[j * (w * n + 1) + 1 + i * n + c] = channels[c][j * w + i];
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, n === 1 ? 0 : 2], 8);
  const out = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  writeFileSync(file, out);
  console.log(file, Math.round(out.length / 1024), 'KB');
}
/** Fill GeoJSON polygons, north first. */
function fill(name) {
  const grid = new Uint8Array(W * H);
  for (const f of JSON.parse(text(name)).features) {
    const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
    for (const rings of polys) for (let j = 0; j < H; j++) {
      const lat = 90 - ((j + 0.5) / H) * 180, xs = [];
      for (const r of rings) for (let k = 1; k < r.length; k++) { const [a, b] = [r[k - 1], r[k]]; if ((a[1] > lat) !== (b[1] > lat)) xs.push(a[0] + ((lat - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(((xs[k] + 180) / 360) * W - 0.5)); i < W && (i + 0.5) / W * 360 - 180 < xs[k + 1]; i++) grid[j * W + i] = 1;
    }
  }
  return grid;
}
/** Kilometres to the nearest marked cell, near enough, by sweeping. */
function distance(mark) {
  const d = new Float32Array(W * H).fill(1e6);
  for (let i = 0; i < d.length; i++) if (mark[i]) d[i] = 0;
  const pass = (js, is, s) => { for (const j of js) {
    const c = Math.max(0.02, Math.cos(((j + 0.5) / H - 0.5) * Math.PI)) * KM, g = Math.hypot(c, KM);
    for (let round = 0; round < 2; round++) for (const i of is) {
      const at = (dj, di) => { const y = j + dj; return y < 0 || y >= H ? 1e6 : d[y * W + ((i + di + W) % W)]; };
      d[j * W + i] = Math.min(d[j * W + i], at(0, -s) + c, at(-s, 0) + KM, at(-s, -1) + g, at(-s, 1) + g);
    }
  } };
  const up = (n) => [...Array(n).keys()];
  for (let k = 0; k < 2; k++) { pass(up(H), up(W), 1); pass(up(H).reverse(), up(W).reverse(), -1); }
  return d;
}
const byte = (a) => Uint8Array.from(a, (v) => Math.max(0, Math.min(255, Math.round(v))));

// ---- the last ice age: where ice and dry land were 21,000 years ago ----
const ice = flip(floats('ice.f32')), land = flip(floats('land.f32')), now = fill('coast0.json');
// Ice is drawn spreading from where the great sheets began to their greatest extent. Only that extent is measured.
const seeds = [[63, -97], [54, -70], [68, -70], [55, -127], [66, 16], [57, -5], [77, 50], [80, -85], [72, -40], [79, -40], [65, -45], [64, -18]];
const seed = new Uint8Array(W * H);
for (const [la, lo] of seeds) for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) seed[(Math.floor(((90 - la) / 180) * H) + j) * W + Math.floor(((lo + 180) / 360) * W) + i] = 1;
for (let j = Math.floor(H * 0.84); j < H; j++) for (let i = 0; i < W; i++) if (now[j * W + i]) seed[j * W + i] = 1;
const inIce = distance(ice.map((v) => 1 - v)), toSeed = distance(seed);
const grow = byte(inIce.map((e, i) => (!ice[i] ? 0 : toSeed[i] < 3500 ? 25 + (230 * e) / (e + toSeed[i] + 1) : Math.min(255, 25 + e * 1.2))));
const inLand = distance(land.map((v) => 1 - v)), toShore = distance(now);
const bared = byte(inLand.map((e, i) => (now[i] ? 255 : land[i] ? 25 + (229 * e) / (e + toShore[i] + 1) : 0)));
png(`${root}/public/textures/earth/iceage.png`, W, H, [grow, bared, now.map((v) => v * 255)]);

// ---- 66 million years ago ----
const old = fill('coast66.json');
const inside = distance(old.map((v) => 1 - v)), outside = distance(old);
// 128 is the shore; one step is 6 km.
png(`${root}/public/textures/earth/cretaceous.png`, W / 2, H / 2, [(() => { const o = new Float32Array((W * H) / 4); for (let j = 0; j < H / 2; j++) for (let i = 0; i < W / 2; i++) { let s = 0; for (const [y, x] of [[0, 0], [0, 1], [1, 0], [1, 1]]) { const k = (2 * j + y) * W + 2 * i + x; s += inside[k] - outside[k]; } o[j * (W / 2) + i] = 128 + s / 4 / 6; } return byte(o); })()]);

// ---- the records ----
const rows = (n) => text(n).split('\n').map((l) => l.trim().replace(/D/g, 'e').split(/\s+/).map(Number)).filter((r) => r.length > 1 && r.every(Number.isFinite));
const round = (v, d) => Number(v.toFixed(d));
const mean = (pairs, step, end) => { const s = Array.from({ length: end }, () => [0, 0]); for (const [t, v] of pairs) { const k = Math.round(t / step); if (k >= 0 && k < end) { s[k][0] += v; s[k][1]++; } } let last = null; return s.map(([a, n]) => (last = n ? round(a / n, 2) : last)); };
const lr = rows('lr04.txt').filter((r) => r.length === 3);
const orbit = rows('la2004.asc').filter((r) => r.length === 4 && r[0] <= 0 && r[0] >= -2000);
const ocean = []; for (let t = 0, k = 0; t <= 2000; t++) { while (lr[k + 1][0] < t) k++; const [a, b] = [lr[k], lr[k + 1]]; ocean.push(round(a[1] + ((t - a[0]) / (b[0] - a[0])) * (b[1] - a[1]), 3)); }
const dome = text('epica.txt').split('\n').map((l) => l.trim().split(/\s+/).map(Number)).filter((r) => r.length >= 5 && r.slice(0, 5).every(Number.isFinite)).map((r) => [r[2] / 1000, r[4]]);
const g = text('gisp2.txt').split('Accumulation rate')[0];
const summit = g.split('\n').map((l) => l.trim().split(/\s+/)).filter((r) => r.length === 2).map((r) => r.map(Number)).filter((r) => r.every(Number.isFinite) && r[0] <= 20);
const data = {
  orbit: { note: 'thousands of years ago = index', e: orbit.map((r) => round(r[1], 6)), tilt: orbit.map((r) => round(r[2], 6)), peri: orbit.map((r) => round(r[3], 5)) },
  ocean, antarctica: mean(dome, 1, 801), greenland: summit.map(([t, v]) => [round(t * 1000, 0), round(v, 2)]),
};
console.log(data.orbit.e.length, ocean.length, data.antarctica.length, data.greenland.length);
writeFileSync(`${root}/public/data/climate.json`, JSON.stringify(data));
