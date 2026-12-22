/**
 * Falling into a black hole, let go from rest far away. Lengths in Schwarzschild radii (r_s), times in r_s/c.
 * In the falling frame nothing special happens at the horizon, so everything here holds on both sides of it.
 * The faller moves at beta = sqrt(1/r) through space that a hoverer would call still.
 */
import { CRITICAL_B, RS_KM_PER_SUN, stepPhoton } from './blackhole';

const C_KM = 299792.458;
/** Seconds light takes to cross one r_s. */
export const rsSeconds = (suns: number): number => (suns * RS_KM_PER_SUN) / C_KM;
/** Time left on the faller's own watch until the centre. */
export const timeLeft = (r: number): number => (2 / 3) * r ** 1.5;

/** Light arriving at a faller at r, from an angle psi away from the hole's direction. Null if it could only come from inside the hole. */
export function fallRay(r: number, psi: number): { b: number; v: number; /** Received over original frequency, for light from far away. */ shift: number } | null {
  const beta = Math.sqrt(1 / r), mu = Math.cos(psi), sn = Math.max(1e-3, Math.sin(psi)), den = 1 - beta * mu;
  if (den <= 0) return null;
  return { b: (r * sn) / den, v: (mu - beta) / (sn * r), shift: 1 / den };
}
/** Follow that light back to the sky. The shader does the same: smaller steps deep inside. Angle swept, or null if it never came from outside. */
export function traceFall(r: number, psi: number, h = 0.02, max = 20000): number | null {
  const ray = fallRay(r, psi);
  if (!ray) return null;
  let u = 1 / r, v = ray.v, phi = 0;
  for (let i = 0; i < max; i++) {
    const s = h / Math.max(1, u), [un, vn] = stepPhoton(u, v, s);
    if (vn > 0 && un >= 1) return null;
    if (un <= 0) return phi + (s * u) / (u - un);
    u = un; v = vn; phi += s;
  }
  return null;
}
/** Angular radius of the black disc the faller sees. 42 degrees at the horizon, and never past 90. */
export function fallShadow(r: number): number {
  // Edge: b is critical, r sin = B (1 - beta cos). Written as one sine.
  const beta = Math.sqrt(1 / r), k = CRITICAL_B / r, R = Math.hypot(1, k * beta), a = Math.atan2(k * beta, 1);
  const s = Math.asin(Math.min(1, k / R));
  // Outside the photon sphere the edge is ahead of the point where the light runs level; inside, beyond it.
  return (r > 1.5 ? s : Math.PI - s) - a;
}

/** When light sent straight out by the faller at r > 1 reaches someone at D, on their clock. */
export function seenAt(r: number, D: number): number {
  const F = (x: number) => x + 2 * Math.sqrt(x) + 2 * Math.log(Math.sqrt(x) - 1);
  return F(D) - F(r) - timeLeft(r);
}
/** The same the other way: where the faller appears to be at time t, given as the time since they appeared at `from`. */
export function appearsAt(t: number, from: number): number {
  const F = (r: number) => seenAt(r, 100) - seenAt(from, 100);
  // Work in the gap to the horizon, which shrinks without end.
  let lo = Math.log(1e-12), hi = Math.log(from - 1);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (F(1 + Math.exp(m)) > t) lo = m; else hi = m; }
  return 1 + Math.exp((lo + hi) / 2);
}
/** Frequency far away over frequency sent, for light with impact parameter b that heads outward from the faller at r > 1. */
export const lampShift = (r: number, b: number): number => {
  const u = 1 / r;
  return (1 - u) / (1 + Math.sqrt(u) * Math.sqrt(Math.max(0, 1 - b * b * u * u * (1 - u))));
};

/** Difference in pull between head and feet, in Earth gravities, for someone two metres tall at r. */
export const stretch = (r: number, suns: number): number => {
  const rs = suns * RS_KM_PER_SUN * 1000;
  // 2GM L / r^3 with 2GM = r_s c^2.
  return (((C_KM * 1000) ** 2 * 2) / (rs * rs * r ** 3)) / 9.81;
};
/** Where that difference reaches `g` Earth gravities. */
export const tearAt = (suns: number, g = 10): number => Math.cbrt(stretch(1, suns) / g);

/**
 * Where something at radius r, an angle `phi` round the hole from a hovering eye at D, appears: its angle from the hole's middle.
 * The light that arrives by the short way round.
 */
export function apparent(D: number, r: number, phi: number): { psi: number; b: number } {
  const reach = (psi: number): number => {
    // Radius of the ray when it has swept phi; 0 if swallowed, Infinity if gone.
    const b = (D * Math.sin(psi)) / Math.sqrt(1 - 1 / D), n = 160, h = phi / n;
    let u = 1 / D, v = Math.sqrt(Math.max(0, 1 / (b * b) - u * u + u ** 3)) * (psi < Math.PI / 2 ? 1 : -1);
    for (let i = 0; i < n; i++) { [u, v] = stepPhoton(u, v, h); if (u >= 1) return 0; if (u <= 0) return Infinity; }
    return 1 / u;
  };
  let lo = 1e-4, hi = Math.PI - 1e-4;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (reach(m) < r) lo = m; else hi = m; }
  const psi = (lo + hi) / 2;
  return { psi, b: (D * Math.sin(psi)) / Math.sqrt(1 - 1 / D) };
}
