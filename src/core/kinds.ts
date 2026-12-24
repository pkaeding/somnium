/** The kinds of galaxy, as clouds of dots. Pure: no drawing. Lengths: 1 is about the edge of the disc. The disc lies flat, y up. */
import { rng } from './galaxy';
export const KINDS = [
  { id: 'round', label: 'Elliptical, round', code: 'E0', flat: 1, youth: 0.03, bar: 0, wind: 0 },
  { id: 'long', label: 'Elliptical, drawn out', code: 'E5', flat: 0.5, youth: 0.03, bar: 0, wind: 0 },
  { id: 'lens', label: 'Lenticular', code: 'S0', flat: 0, youth: 0.07, bar: 0, wind: 0 },
  { id: 'spiral', label: 'Spiral', code: 'Sb', flat: 0, youth: 0.5, bar: 0, wind: 0.3 },
  { id: 'open', label: 'Spiral, loosely wound', code: 'Sc', flat: 0, youth: 0.6, bar: 0, wind: 0.52 },
  { id: 'barred', label: 'Barred spiral', code: 'SBb', flat: 0, youth: 0.5, bar: 0.45, wind: 0.32 },
  { id: 'irregular', label: 'Irregular', code: 'Irr', flat: 0, youth: 0.75, bar: 0, wind: 0 },
] as const;
export type Kind = (typeof KINDS)[number];
/** `n` dots, x y z each. The first half are old stars, the second half young ones. */
export function cloud(kind: Kind, n: number, seed = 26): Float32Array {
  const r = rng(seed), g = () => (r() + r() + r() + r() - 2) * 0.87, out = new Float32Array(n * 3);
  const lumps = Array.from({ length: 7 }, () => [g() * 0.75, g() * 0.18, g() * 0.55, 0.1 + 0.22 * r()] as const);
  for (let i = 0; i < n; i++) {
    const young = i >= n / 2; let p: [number, number, number];
    if (kind.flat) { const z = r() * 2 - 1, a = r() * 2 * Math.PI, q = Math.sqrt(1 - z * z), d = Math.min(1.15, 0.13 * (1 / Math.max(0.1, r() ** 0.6) - 0.85)); p = [d * q * Math.cos(a), d * z * kind.flat, d * q * Math.sin(a)]; }
    else if (kind.id === 'irregular') { const l = lumps[Math.floor(r() * (young ? 7 : 3))]!, s = young ? l[3] : 0.42; p = [l[0] * (young ? 1 : 0.4) + g() * s, l[1] + g() * s * 0.4, l[2] * (young ? 1 : 0.4) + g() * s * 0.8]; }
    else if (!young && r() < 0.42) { const s = 0.15; p = kind.bar && r() < 0.7 ? [(r() * 2 - 1) * kind.bar, g() * 0.07, g() * 0.09] : [g() * s, g() * s * 0.8, g() * s]; }
    else {
      const from = kind.bar || 0.12, far = from - Math.log(1 - r() * 0.97) * 0.3, d = far > 1.1 ? from + (1.1 - from) * Math.sqrt(r()) : far, arms = kind.wind && (young || r() < 0.45);
      const a = arms ? Math.floor(r() * 2) * Math.PI + Math.log(d / from) / kind.wind + g() * (young ? 0.36 : 0.6) : r() * 2 * Math.PI; p = [d * Math.cos(a), g() * 0.035, d * Math.sin(a)];
    }
    out.set(p, i * 3);
  }
  return out;
}
