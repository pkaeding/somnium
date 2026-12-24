/** Mercury turns three times for every two laps of the Sun. Pure: no drawing. Days, degrees. */
export const LAP = 87.969, SPIN = LAP / 1.5, DAY = 2 * LAP, OVAL = 0.20563, A = 0.3871;
/** Where it is on its path: angle from its nearest point, counted up without end, and distance in Earth's. */
export function path(day: number): { angle: number; au: number } {
  const laps = Math.floor(day / LAP), m = (2 * Math.PI * (day - laps * LAP)) / LAP; let e = m; for (let i = 0; i < 12; i++) e -= (e - OVAL * Math.sin(e) - m) / (1 - OVAL * Math.cos(e));
  let a = 2 * Math.atan2(Math.sqrt(1 + OVAL) * Math.sin(e / 2), Math.sqrt(1 - OVAL) * Math.cos(e / 2)); if (a < 0) a += 2 * Math.PI;
  return { angle: 360 * laps + (a * 180) / Math.PI, au: A * (1 - OVAL * Math.cos(e)) };
}
export const turned = (day: number): number => (360 * day) / SPIN;
/** How far past overhead the Sun is, for someone standing this far round from the place under it at the start. Not wrapped. */
export const past = (day: number, place: number): number => turned(day) - path(day).angle - place;
export const up = (day: number, place: number): boolean => Math.cos((past(day, place) * Math.PI) / 180) > 0;
/** The Sun's speed across the sky, degrees a day. Below nothing, it goes backwards. */
export const pace = (day: number): number => (past(day + 0.05, 0) - past(day - 0.05, 0)) / 0.1;
/** Times that the Sun comes up in one morning. The rest of the long day, it may bob up again at dusk. */
export const sunrises = (place: number): number => { let n = 0; for (let d = -44; d < 44; d += 0.01) if (!up(d, place) && up(d + 0.01, place)) n++; return n; };
/** The Sun's width there, against its width from Earth. */
export const wide = (day: number): number => 1 / path(day).au;
