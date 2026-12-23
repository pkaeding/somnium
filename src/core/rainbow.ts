/** Light through drops and ice. Pure: no drawing. Angles in degrees unless it says otherwise. */
const RAD = Math.PI / 180;
export type Stuff = 'water' | 'methane';
/** How strongly each colour bends. Wavelength in nanometres. */
export const bend = (nm: number, stuff: Stuff = 'water'): number => (stuff === 'water' ? 1.3247 + 3088 / nm ** 2 : 1.2785 + 2700 / nm ** 2);
/** A ray that meets a round drop at `b` (0 the middle, 1 the edge) and bounces `k` times inside: how far from straight back it comes out. */
export function out(b: number, n: number, k = 1): number { const i = Math.asin(b), r = Math.asin(b / n), d = Math.PI * k + 2 * i - 2 * (k + 1) * r; return Math.abs(k === 1 ? Math.PI - d : d - Math.PI) / RAD; }
/** Where the rays crowd together. */
export const crowd = (n: number, k = 1): number => Math.sqrt(1 - (n * n - 1) / (k * (k + 2)));
/** Radius of the bow round the point straight opposite the Sun. */
export const bow = (nm: number, k = 1, stuff: Stuff = 'water'): number => out(crowd(bend(nm, stuff), k), bend(nm, stuff), k);
/** Radius of the ring that six-sided ice makes round the Sun or Moon. */
export const ring = (nm: number): number => (2 * Math.asin(iceBend(nm) * Math.sin(30 * RAD))) / RAD - 60;
export const iceBend = (nm: number): number => 1.2997 + 3000 / nm ** 2;
/** Height of the top of the bow above the ground, with the Sun this high. Below nothing, there is no bow. */
export const top = (sun: number, stuff: Stuff = 'water'): number => bow(650, 1, stuff) - sun;
/** The points of a ray's path through a drop of radius 1, light coming from the left along x. */
export function path(b: number, n: number, k = 1, far = 2.4): [number, number][] {
  const i = Math.asin(b), r = Math.asin(b / n), pts: [number, number][] = [[-far, b]]; let a = Math.PI - i;
  // Each leg inside turns the point on the rim by the same angle.
  for (let j = 0; j <= k + 1; j++) { pts.push([Math.cos(a), Math.sin(a)]); if (j <= k) a -= Math.PI - 2 * r; }
  const [x, y] = pts.at(-1)!, h = -(Math.PI * k + 2 * i - 2 * (k + 1) * r); pts.push([x + far * Math.cos(h), y + far * Math.sin(h)]); return pts;
}
