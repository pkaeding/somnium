/** A magnetar's field. Pure: no drawing. */
import type { Vec3 } from './vec';
/** Tesla at the surface, and the star's half-width in km. */
export const SURFACE = 1e10, STAR_KM = 10, EARTH_T = 5e-5, FRIDGE_T = 5e-3;
/** A plain two-ended magnet's pull falls with the cube of the distance. */
export const field = (km: number): number => SURFACE * (STAR_KM / km) ** 3;
export const EFFECTS: readonly [number, string][] = [
  [1.5e4, 'You could not exist. Atoms themselves are pulled into needles, and no chemistry works'],
  [100, 'Deadly at once. The field upsets the way your atoms hold together'],
  [10, 'Stronger than a hospital scanner. Your nerves would misfire'],
  [0.5, 'Keys, coins and belt buckles would fly off toward it'],
  [1e-3, 'It would wipe the magnetic strip of every bank card you own'],
  [0, 'Every compass on Earth would point to it instead of north'],
];
export const effect = (km: number): string => EFFECTS.find(([t]) => field(km) >= t)![1];
/** One line of the field, out from one pole and back to the other. `reach` is how far out it goes, in star half-widths; `twist` winds it round. */
export function fieldLine(reach: number, turn: number, twist = 0, n = 48): Vec3[] {
  const from = Math.asin(Math.sqrt(1 / reach));
  return Array.from({ length: n + 1 }, (_, i) => { const a = from + ((Math.PI - 2 * from) * i) / n, r = reach * Math.sin(a) ** 2, p = turn + twist * Math.cos(a); return [r * Math.sin(a) * Math.cos(p), r * Math.cos(a), r * Math.sin(a) * Math.sin(p)] as Vec3; });
}
