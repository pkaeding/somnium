import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { raDecToWorld } from '../src/core/frames';
import { fromGalactic, pictureAt, stripLookup } from '../src/core/skylight';
import { dot } from '../src/core/vec';
import { BANDS } from '../src/data/skylight';

describe('sky in other light', () => {
  it('has a picture for each band, longest waves first', () => {
    for (const b of BANDS) expect(existsSync(`public/textures/sky/${b.id}.jpg`), b.id).toBe(true);
    for (let i = 1; i < BANDS.length; i++) expect(BANDS[i]!.metres).toBeLessThan(BANDS[i - 1]!.metres);
  });
  it('knows where the galaxy’s middle is', () => {
    // Sagittarius A*: 17h45m40s, -29.008 degrees.
    expect(dot(fromGalactic(0, 0), raDecToWorld(266.417, -29.008))).toBeGreaterThan(Math.cos(0.002));
    expect(dot(fromGalactic(0, 90), raDecToWorld(192.859, 27.128))).toBeGreaterThan(0.99999);
  });
  it('finds places in the pictures', () => {
    expect(pictureAt(raDecToWorld(0, 0))[0]).toBeCloseTo(0.5, 6);
    expect(pictureAt(raDecToWorld(90, 0))[0]).toBeCloseTo(0.25, 6);
    expect(pictureAt(raDecToWorld(270, 45))).toEqual([expect.closeTo(0.75, 6), expect.closeTo(0.25, 6)]);
  });
  it('unrolls the Milky Way inside the picture', () => {
    const l = stripLookup(90, 10, 14, 1024, 512);
    expect(Math.max(...l)).toBeLessThan(1024 * 512);
    expect(new Set(l).size).toBeGreaterThan(800);
  });
});
