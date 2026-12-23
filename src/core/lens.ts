/** Light bent by weight. Pure: no drawing. Angles in seconds of arc. */
const ARC = 206264.806;
/** Bending radius of one Sun, km: 4GM/c². */
export const SUN4 = 5.90650;
export const EDGE = (SUN4 / 695700) * ARC;
const KM_MPC = 3.0856776e19;
/** The scene's distances, millions of parsecs, as the sky's own geometry has them: to the lens, to the source, and between. */
export const FAR = { lens: 1000, source: 1700, between: 1100 };
/** Radius of the ring made by a weight in Suns. */
export const ring = (suns: number, d = FAR): number => Math.sqrt(((suns * SUN4) / KM_MPC) * (d.between / (d.lens * d.source))) * ARC;
export type P = [number, number];
/** Where in the background you are really looking, when you look at `p`. `flat` squashes the lens. */
export function back([x, y]: P, radius: number, flat = 0): P { const r = Math.hypot(x, y) || 1e-9; return [x - (radius * x) / r + flat * radius * x, y - (radius * y) / r - flat * radius * y]; }
/** All the places a point behind the lens shows up, found by searching the picture. */
export function images(at: P, radius: number, flat = 0): P[] {
  const N = 60, W = radius * 2.6 + Math.hypot(...at), h = (2 * W) / N, out: P[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    let p: P = [-W + (i + 0.5) * h, -W + (j + 0.5) * h]; const s = p;
    for (let k = 0; k < 14; k++) { const b = back(p, radius, flat), e = 1e-5 * radius, bx = back([p[0] + e, p[1]], radius, flat), by = back([p[0], p[1] + e], radius, flat), a = (bx[0] - b[0]) / e, c = (bx[1] - b[1]) / e, q = (by[0] - b[0]) / e, d = (by[1] - b[1]) / e, D = a * d - q * c; if (Math.abs(D) < 1e-6) break; const u = at[0] - b[0], v = at[1] - b[1]; p = [p[0] + (d * u - q * v) / D, p[1] + (a * v - c * u) / D]; if (Math.hypot(p[0] - s[0], p[1] - s[1]) > 2 * h) break; }
    const b = back(p, radius, flat); if (Math.hypot(b[0] - at[0], b[1] - at[1]) < 1e-4 * radius && Math.hypot(...p) > 0.02 * radius && !out.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 0.02 * radius)) out.push(p);
  }
  return out;
}
