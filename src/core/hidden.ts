/** Finding a planet by the pull it has on another. Pure: no drawing. AU, years, Suns; the Sun's pull is 4π². */
const GM = 4 * Math.PI ** 2;
export const FROM = 1781, TO = 1846;
/** Mean places round the Sun in 1800, degrees, close to the truth; paths taken as circles in one plane. */
export const URANUS = { a: 19.19, at: 175 }, NEPTUNE = { a: 30.07, at: 226.5, weight: 1 / 19412 };
const rate = (a: number): number => 360 / a ** 1.5;
export const placeOf = (p: { a: number; at: number }, year: number): number => ((((p.at + rate(p.a) * (year - 1800)) % 360) + 360) % 360);
export interface Guess { a: number; /** Degrees round the Sun in 1846. */ at: number; /** In Suns. */ weight: number }
export const TRUE: Guess = { a: NEPTUNE.a, at: placeOf(NEPTUNE, 1846.73), weight: NEPTUNE.weight };
/** Seconds of arc by which Uranus strays, year by year, from the best plain path that could be drawn through the same sightings. */
export function strays(g: Guess): number[] {
  const D = Math.PI / 180, H = 0.05, w0 = rate(URANUS.a) * D, th0 = placeOf(URANUS, FROM) * D;
  // Small push away from a circle: r outward, s along it.
  let r = 0, s = 0, u = 0, v = 0; const line: number[] = [], A = URANUS.a;
  for (let k = 0, t = FROM; t <= TO + 1e-6; k++, t += H) {
    if (k % 20 === 0) line.push((s / A) / D * 3600);
    const th = th0 + w0 * (t - FROM), ph = (g.at + rate(g.a) * (t - 1846.73)) * D, dx = g.a * Math.cos(ph - th) - A, dy = g.a * Math.sin(ph - th), q = (dx * dx + dy * dy) ** 1.5, G = GM * g.weight, fr = G * (dx / q - Math.cos(ph - th) / g.a ** 2), fs = G * (dy / q - Math.sin(ph - th) / g.a ** 2);
    const ar = 3 * w0 * w0 * r + 2 * w0 * v + fr, as = -2 * w0 * u + fs; u += ar * H; v += as * H; r += u * H; s += v * H;
  }
  return flatten(line, w0);
}
/** Take away what a slightly different plain path would explain: a shift, a steady drift, and one swing each lap. */
function flatten(y: number[], w: number): number[] {
  const B = y.map((_, t) => [1, t / 65, Math.cos(w * t), Math.sin(w * t)]), M = Array.from({ length: 4 }, (_, i) => [...Array.from({ length: 4 }, (_, j) => B.reduce((q, b) => q + b[i]! * b[j]!, 0)), B.reduce((q, b, t) => q + b[i]! * y[t]!, 0)]);
  for (let i = 0; i < 4; i++) { let p = i; for (let k = i; k < 4; k++) if (Math.abs(M[k]![i]!) > Math.abs(M[p]![i]!)) p = k; [M[i], M[p]] = [M[p]!, M[i]!]; for (let k = 0; k < 4; k++) if (k !== i) { const f = M[k]![i]! / M[i]![i]!; for (let j = i; j < 5; j++) M[k]![j]! -= f * M[i]![j]!; } }
  return y.map((q, t) => q - B[t]!.reduce((z, b, i) => z + (b * M[i]![4]!) / M[i]![i]!, 0));
}
export const SEEN = strays(TRUE);
/** Typical miss between a guess and what was seen, seconds of arc; the weight is set to fit best, as the hunters had to do. */
export function miss(a: number, at: number): { off: number; weight: number } {
  const y = strays({ a, at, weight: NEPTUNE.weight }); let p = 0, q = 0; y.forEach((v, i) => { p += v * SEEN[i]!; q += v * v; }); const k = Math.max(0, p / q);
  return { off: Math.sqrt(y.reduce((z, v, i) => z + (k * v - SEEN[i]!) ** 2, 0) / y.length), weight: k * NEPTUNE.weight };
}
export const apart = (a: number, b: number): number => { const d = (((a - b) % 360) + 360) % 360; return Math.min(d, 360 - d); };

/** Far-off little worlds with very long paths: closest and average distance, and which way the near end of the path points, degrees. */
export const FAR: readonly { name: string; q: number; a: number; way: number }[] = [
  { name: 'Sedna', q: 76.3, a: 485, way: 95.6 }, { name: '2012 VP113', q: 80.4, a: 261, way: 24.3 }, { name: 'Leleākūhonua', q: 64.8, a: 1193, way: 58.5 }, { name: '2013 SY99', q: 50, a: 733, way: 61.7 },
  { name: '2010 GB174', q: 48.6, a: 342, way: 118 }, { name: 'Alicanto', q: 47.3, a: 327, way: 32.7 }, { name: '2007 TG422', q: 35.6, a: 502, way: 38.4 }, { name: '2013 RF98', q: 36.1, a: 370, way: 19.2 },
  { name: '2014 SR349', q: 47.7, a: 312, way: 15.6 }, { name: '2015 RX245', q: 45.7, a: 421, way: 73.4 }, { name: '2015 BP519', q: 35.2, a: 433, way: 123.3 }, { name: '2017 OF201', q: 44.9, a: 837, way: 306.3 }, { name: '2023 KQ14', q: 65.9, a: 251.9, way: 270.8 },
];
/** Those that don't fit the crowd. */
export const ODD = ['2015 BP519', '2017 OF201', '2023 KQ14'];
export const NINE = { q: 200, a: 290, way: 236, weight: 4.4, years: 4940 };
export const loop = (o: { q: number; a: number; way: number }, n = 120): [number, number][] => { const e = 1 - o.q / o.a, w = (o.way * Math.PI) / 180; return Array.from({ length: n + 1 }, (_, i) => { const E = (2 * Math.PI * i) / n, x = o.a * (Math.cos(E) - e), y = o.a * Math.sqrt(1 - e * e) * Math.sin(E); return [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]; }); };
