/** Reading a picture of the whole sky. Pure: no drawing. */
import { GAL_AXES_WORLD, worldToRaDec } from './frames';
import { DEG } from './units';
import { add, scale, type Vec3 } from './vec';

/** World direction of a galactic longitude and latitude, degrees. */
export function fromGalactic(l: number, b: number): Vec3 {
  const [x, y, z] = GAL_AXES_WORLD;
  const c = Math.cos(b * DEG);
  return add(add(scale(x, c * Math.cos(l * DEG)), scale(y, c * Math.sin(l * DEG))), scale(z, Math.sin(b * DEG)));
}
/** Where a direction falls in the pictures, 0 to 1 from the top left. Right ascension 0 is in the middle and grows leftward. */
export function pictureAt(dir: Vec3): [number, number] {
  const { ra, dec } = worldToRaDec(dir);
  return [(((0.5 - ra / 360) % 1) + 1) % 1, 0.5 - dec / 180];
}
/** For each point of a strip along the Milky Way, centred on the galaxy's middle, which picture point to use. */
export function stripLookup(width: number, height: number, reach: number, picW: number, picH: number): Uint32Array {
  const out = new Uint32Array(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const [u, v] = pictureAt(fromGalactic(180 - ((i + 0.5) / width) * 360, reach - ((j + 0.5) / height) * 2 * reach));
    out[j * width + i] = Math.min(picH - 1, Math.floor(v * picH)) * picW + Math.min(picW - 1, Math.floor(u * picW));
  }
  return out;
}
