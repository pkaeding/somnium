/** Saturn's rings. Pure: no drawing. Lengths in km from Saturn's middle. */
import { position, spin } from './ephemeris';
import { dot, norm, sub } from './vec';
import { rng } from './galaxy';
export const SATURN = 58232, MIMAS = 185539;
/** Named parts, inner and outer edge. */
export const PARTS = [['C ring', 74658, 92000], ['B ring', 92000, 117580], ['Cassini Division', 117580, 122170], ['A ring', 122170, 136775]] as const;
/** Nearer than this, a loose moon with this many kg in a cubic metre is pulled apart. */
export const limit = (density: number): number => 2.44 * SATURN * (687 / density) ** (1 / 3);
/** Hours for one lap. */
export const lap = (km: number): number => (2 * Math.PI * Math.sqrt(km ** 3 / 37931206)) / 3600;
/** How far open the rings look from Earth, degrees; below nothing we see their south side. */
export const open = (ms: number): number => (Math.asin(dot(spin('saturn', ms).pole, norm(sub(position('earth', ms), position('saturn', ms))))) * 180) / Math.PI;
export interface Crumbs { n: number; /** Offset outward, along and up, in moon radii. */ off: Float32Array }
export function crumbs(n: number, seed: number): Crumbs { const d = rng(seed), off = new Float32Array(3 * n); for (let i = 0; i < n; i++) { const z = 2 * d() - 1, a = 2 * Math.PI * d(), r = Math.cbrt(d()), s = Math.sqrt(1 - z * z); off.set([r * s * Math.cos(a), r * s * Math.sin(a), r * z], 3 * i); } return { n, off }; }
/** Where the crumbs are, this many hours after a moon of this size began at this distance. Whole, they go round together; loose, each keeps its own time. */
export function strewn(c: Crumbs, at: number, size: number, hours: number, loose: boolean, out: Float32Array, unit: number): void {
  const w0 = (2 * Math.PI) / lap(at), flat = loose ? Math.exp(-hours / 60) : 1;
  for (let i = 0; i < c.n; i++) { const x = c.off[3 * i]! * size, y = c.off[3 * i + 1]! * size, z = c.off[3 * i + 2]! * size;
    if (!loose) { const a = w0 * hours, r = at + x; out[3 * i] = (r * Math.cos(a) - y * Math.sin(a)) * unit; out[3 * i + 1] = z * unit; out[3 * i + 2] = -(r * Math.sin(a) + y * Math.cos(a)) * unit; continue; }
    const r = at + x, a = y / at + ((2 * Math.PI) / lap(r)) * hours; out[3 * i] = r * Math.cos(a) * unit; out[3 * i + 1] = z * flat * unit; out[3 * i + 2] = -r * Math.sin(a) * unit; }
}
