import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { ARCTIC, CLAIMS, DRY, sea, TOP, volume } from '../src/core/marssea';
/** The grey picture, undone: metres at a latitude and longitude, by the same rule as the shader. */
const png = readFileSync('public/textures/mars/heights.png'), at = png.indexOf('IDAT'), rows = inflateSync(png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)));
const high = (lat: number, lon: number) => { const y = Math.floor((90 - lat) * 2), x = Math.floor((lon + 180) * 2), c = rows[y * 721 + 1 + x]!; return c < 205 ? c * 40 - 8200 : (c - 205) * 440; };
describe('the lost seas of Mars', () => {
  it('has the heights in the right places', () => {
    expect(high(18.6, -133.8)).toBeGreaterThan(18000); // Olympus Mons
    expect(high(-42.4, 70.5)).toBeLessThan(-5500); // Hellas
    expect(Math.abs(high(22.3, -48) - -3600)).toBeLessThan(250); // Viking 1's landing place
    expect(Math.abs(high(-4.6, 137.4) - -4450)).toBeLessThan(400); // Curiosity's
  });
  it('covers about 19% of Mars with the more likely sea, as much water as NASA says was lost', () => { const s = sea(CLAIMS[0].level); expect(s.share).toBeGreaterThan(0.17); expect(s.share).toBeLessThan(0.21); expect(Math.abs(s.deep - 137)).toBeLessThan(15); expect(volume(CLAIMS[0].level)).toBeGreaterThan(0.9 * ARCTIC); });
  it('only ever covers more as it rises, and is empty at the bottom', () => { expect(sea(DRY).share).toBeLessThan(0.0001); let b = -1; for (let l = DRY; l <= TOP; l += 90) { const s = sea(l).share; expect(s).toBeGreaterThanOrEqual(b); b = s; } });
});
