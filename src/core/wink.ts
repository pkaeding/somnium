/** Algol: two stars that pass in front of one another. Pure: no drawing. Lengths in Suns' radii, days, degrees. */
export const LAP = 2.867321, APART = 13.33, TILT = 8.7, SHOWS = 2.1;
export const BIG = { r: 2.73, weight: 3.17, kelvin: 13000, light: 1 }, DIM = { r: 3.48, weight: 0.7, kelvin: 4500, light: 0.0315 }, THIRD = 0.082;
/** Area shared by two discs this far apart. */
export function overlap(a: number, b: number, d: number): number {
  if (d >= a + b) return 0; if (d <= Math.abs(a - b)) return Math.PI * Math.min(a, b) ** 2;
  const p = Math.acos((d * d + a * a - b * b) / (2 * d * a)), q = Math.acos((d * d + b * b - a * a) / (2 * d * b));
  return a * a * (p - Math.sin(2 * p) / 2) + b * b * (q - Math.sin(2 * q) / 2);
}
/** From the bright star to the dim one: across, up, toward us. The dim one is in front at 0. */
export const gap = (phase: number, tilt: number): [number, number, number] => { const u = 2 * Math.PI * phase, t = (tilt * Math.PI) / 180, z = APART * Math.cos(u); return [APART * Math.sin(u), -z * Math.sin(t), z * Math.cos(t)]; };
/** Light that reaches us, 1 when nothing is hidden. */
export function light(phase: number, tilt: number): number {
  const [x, y, z] = gap(phase, tilt), hid = overlap(BIG.r, DIM.r, Math.hypot(x, y)), all = BIG.light + DIM.light + THIRD;
  return (all - (z > 0 ? (BIG.light * hid) / (Math.PI * BIG.r ** 2) : (DIM.light * hid) / (Math.PI * DIM.r ** 2))) / all;
}
export const magnitude = (phase: number, tilt: number): number => SHOWS - 2.5 * Math.log10(light(phase, tilt));
/** Hours that the main dip lasts. */
export const dipHours = (tilt: number): number => { let n = 0; for (let i = -2000; i < 2000; i++) { const [x, y, z] = gap(i / 8000, tilt); if (z > 0 && Math.hypot(x, y) < BIG.r + DIM.r) n++; } return (n / 8000) * LAP * 24; };
