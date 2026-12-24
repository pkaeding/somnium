/** Finding your way in space. Pure: no drawing. */
import { dot, type Vec3 } from './vec';
export const LIGHT = 299792.458;
/** Seconds there and back over this many km. */
export const echo = (km: number): number => (2 * km) / LIGHT;
/** Change in a radio note of this many million cycles a second, in cycles a second, for a craft going away at km/s. */
export const shift = (kms: number, mhz: number): number => -(kms / LIGHT) * mhz * 1e6;
/** Pick out stars by the gaps between them, as a star camera does: which known three have these three gaps (cosines)? */
export function recognise(seen: readonly [Vec3, Vec3, Vec3], known: readonly Vec3[], slack = 2e-5): [number, number, number] | null {
  const [a, b, c] = seen, ab = dot(a, b), ac = dot(a, c), bc = dot(b, c); let got: [number, number, number] | null = null;
  for (let i = 0; i < known.length; i++) for (let j = 0; j < known.length; j++) { if (i === j || Math.abs(dot(known[i]!, known[j]!) - ab) > slack) continue;
    for (let k = 0; k < known.length; k++) if (k !== i && k !== j && Math.abs(dot(known[i]!, known[k]!) - ac) < slack && Math.abs(dot(known[j]!, known[k]!) - bc) < slack) { if (got) return null; got = [i, j, k]; } }
  return got;
}
