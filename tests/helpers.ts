import { readFileSync } from 'node:fs';
import { decodeMeta, decodeStars } from '../src/core/stars';

export function loadCatalog() {
  const b = readFileSync('public/data/stars.bin');
  const catalog = decodeStars(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  const meta = decodeMeta(JSON.parse(readFileSync('public/data/catalog.json', 'utf8')));
  const find = (name: string) => {
    const s = meta.named.find((n) => n.name === name);
    if (!s) throw new Error(`no star ${name}`);
    return s.index;
  };
  return { catalog, meta, find };
}
