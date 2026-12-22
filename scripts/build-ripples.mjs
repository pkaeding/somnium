// Thins the published GW150914 signal to what the page needs. Usage: node scripts/build-ripples.mjs <folder>
// The folder holds fig1-observed-H.txt, fig1-observed-L.txt and fig1-waveform-H.txt from
// https://gwosc.org/s/events/GW150914/P150914/ (CC BY 4.0, Gravitational Wave Open Science Center).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const STEP = 4, dir = process.argv[2];
const read = (f) => readFileSync(join(dir, f), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.trim().split(/\s+/).map(Number));
const thin = (rows) => rows.filter((_, i) => i % STEP === 0).map((r) => Math.round(r[1] * 100));
const [h, l, w] = ['fig1-observed-H.txt', 'fig1-observed-L.txt', 'fig1-waveform-H.txt'].map(read);
for (const rows of [h, l, w]) if (rows.some((r) => r.length !== 2 || !r.every(Number.isFinite))) throw new Error('unexpected row');
writeFileSync('src/data/ripples.ts', `/**
 * GW150914 as the two LIGO detectors recorded it, and the best-fitting calculated wave, filtered to 35-350 Hz.
 * Gravitational Wave Open Science Center (gwosc.org), CC BY 4.0, data behind figure 1 of Abbott et al. 2016.
 * Made by scripts/build-ripples.mjs: every fourth sample, in units of 1e-23.
 */
export const START = ${h[0][0]};
export const STEP = ${(h[STEP][0] - h[0][0]).toPrecision(8)};
export const HANFORD: readonly number[] = [${thin(h)}];
export const LIVINGSTON: readonly number[] = [${thin(l)}];
export const FITTED: readonly number[] = [${thin(w)}];
`);
