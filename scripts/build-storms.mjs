/**
 * Strong magnetic storm days and the Sun's radio glow, year by year, from GFZ Potsdam's index file (CC BY 4.0).
 * The sunspot column has a stricter licence and is not used.
 *   node scripts/build-storms.mjs <Kp_ap_Ap_SN_F107_since_1932.txt> src/data/storms.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
const [, , from, to] = process.argv;
const years = new Map();
for (const line of readFileSync(from, 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const c = line.trim().split(/\s+/).map(Number);
  const y = years.get(c[0]) ?? years.set(c[0], { strong: 0, glow: [], top: 0 }).get(c[0]);
  const peak = Math.max(...c.slice(7, 15));
  if (peak > 6.5) y.strong++;
  y.top = Math.max(y.top, peak);
  if (c[26] > 0) y.glow.push(c[26]);
}
const rows = [...years].map(([y, v]) => `  [${y}, ${v.strong}, ${v.glow.length > 180 ? Math.round(v.glow.reduce((a, b) => a + b) / v.glow.length) : 'null'}],`);
writeFileSync(to, `/** Made by scripts/build-storms.mjs from GFZ Potsdam's Kp file. Year, days with a strong magnetic storm (Kp 7 or more), and the Sun's mean radio glow at 10.7 cm. */\nexport const STORM_YEARS: readonly (readonly [year: number, days: number, glow: number | null])[] = [\n${rows.join('\n')}\n];\n`);
console.log([...years].filter(([y]) => [1932, 1947, 1960, 1989, 2003, 2009, 2024, 2026].includes(y)).map(([y, v]) => [y, v.strong, v.top]));
