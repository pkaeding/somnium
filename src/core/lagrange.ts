/** Five places that go round with a planet. Pure: no drawing. The Sun and planet stand still at (-m, 0) and (1 - m, 0), and the whole picture turns once in 2π. */
export type P2 = [number, number];
/** The planet's share of the weight: Earth's (with the Moon), Jupiter's, and one drawn heavy so that things happen faster. */
export const EARTH = 3.04e-6, JUPITER = 9.54e-4, HEAVY = 0.01;
/** Below this share the last two places are safe. */
export const LIMIT = (1 - Math.sqrt(23 / 27)) / 2;
export function push(m: number, [x, y]: P2, [u, v]: P2): P2 {
  const a = ((x + m) ** 2 + y * y) ** 1.5, b = ((x - 1 + m) ** 2 + y * y) ** 1.5;
  return [x + 2 * v - ((1 - m) * (x + m)) / a - (m * (x - 1 + m)) / b, y - 2 * u - ((1 - m) * y) / a - (m * y) / b];
}
/** The five, in order. */
export function points(m: number): P2[] {
  const find = (lo: number, hi: number): P2 => { const f = (x: number) => push(m, [x, 0], [0, 0])[0]; const s = Math.sign(f(lo)); for (let i = 0; i < 80; i++) { const c = (lo + hi) / 2; if (Math.sign(f(c)) === s) lo = c; else hi = c; } return [(lo + hi) / 2, 0]; };
  return [find(0.3, 1 - m - 1e-4), find(1 - m + 1e-4, 1.8), find(-1.6, -0.4), [0.5 - m, Math.sqrt(3) / 2], [0.5 - m, -Math.sqrt(3) / 2]];
}
export interface Rock { at: P2; v: P2 }
/** Let a rock go for a time, 2π to the year. */
export function drift(m: number, r: Rock, time: number, dt = 0.004): Rock {
  let { at, v } = r; const n = Math.max(1, Math.ceil(time / dt)), h = time / n;
  for (let i = 0; i < n; i++) {
    const a1 = push(m, at, v), p2: P2 = [at[0] + (h / 2) * v[0], at[1] + (h / 2) * v[1]], v2: P2 = [v[0] + (h / 2) * a1[0], v[1] + (h / 2) * a1[1]], a2 = push(m, p2, v2), p3: P2 = [at[0] + (h / 2) * v2[0], at[1] + (h / 2) * v2[1]], v3: P2 = [v[0] + (h / 2) * a2[0], v[1] + (h / 2) * a2[1]], a3 = push(m, p3, v3), p4: P2 = [at[0] + h * v3[0], at[1] + h * v3[1]], v4: P2 = [v[0] + h * a3[0], v[1] + h * a3[1]], a4 = push(m, p4, v4);
    at = [at[0] + (h / 6) * (v[0] + 2 * v2[0] + 2 * v3[0] + v4[0]), at[1] + (h / 6) * (v[1] + 2 * v2[1] + 2 * v3[1] + v4[1])]; v = [v[0] + (h / 6) * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]), v[1] + (h / 6) * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1])];
  }
  return { at, v };
}
/** Km from Earth to its second point. */
export const PARK = (points(EARTH)[1]![0] - (1 - EARTH)) * 149597870.7;
/** Webb's loop: the longest way along Earth's path, and up and down, km; and its time, days. Rounded. */
export const LOOP = { side: 800000, up: 400000, near: 250000, days: 180 };
/** Where to let a rock go near place 1 to 5: a little along the circle at the safe two, and a hair to one side at the others. */
export function near(m: number, place: number): P2 { const [x, y] = points(m)[place - 1]!; return place > 3 ? [x - y * 0.06, y + x * 0.06] : [x + 0.004, y + 0.002]; }
