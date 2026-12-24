/**
 * The heights of Mars, from NASA's laser survey (MOLA, public domain), as a small grey picture, and a table of how much a sea would cover.
 *   https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg004/megt90n000cb.img
 *   node scripts/build-mars.mjs <megt90n000cb.img> public/textures/mars/heights.png src/data/marsheights.ts
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
const [, , from, png, table] = process.argv, raw = readFileSync(from), W = 1440, H = 720, w = W / 2, h = H / 2;
const at = (x, y) => raw.readInt16BE((y * W + ((x + W) % W)) * 2);
// Fine steps of 40 m below the zero level, where the seas are, and coarse ones above. The shader in render/marssea.ts undoes this.
const code = (m) => Math.round(m < 0 ? Math.max(0, (m + 8200) / 40) : Math.min(255, 205 + m / 440));
const rows = Buffer.alloc((w + 1) * h);
// The survey starts at longitude 0; our pictures start at 180 west.
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = 2 * x + W / 2, Y = 2 * y; rows[y * (w + 1) + 1 + x] = code((at(X, Y) + at(X + 1, Y) + at(X, Y + 1) + at(X + 1, Y + 1)) / 4); }
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8;
mkdirSync(dirname(png), { recursive: true });
writeFileSync(png, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
const out = []; let all = 0; for (let y = 0; y < H; y++) all += W * Math.cos(((y + 0.5) / H - 0.5) * Math.PI);
for (let level = -8000; level <= 0; level += 250) { let area = 0, deep = 0; for (let y = 0; y < H; y++) { const c = Math.cos(((y + 0.5) / H - 0.5) * Math.PI); for (let x = 0; x < W; x++) { const d = level - at(x, y); if (d > 0) { area += c; deep += c * d; } } } out.push([level, +((100 * area) / all).toFixed(2), +(deep / all).toFixed(1)]); }
writeFileSync(table, `/** Made by scripts/build-mars.mjs from NASA's MOLA heights. Sea level in metres, share of Mars covered (%), and the depth of that water if spread evenly over all of Mars (m). */\nexport const SEAS: readonly (readonly [number, number, number])[] = [\n${out.map((r) => `  [${r.join(', ')}],`).join('\n')}\n];\n`);
