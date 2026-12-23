/** From the oldest light to today: the size and age of the universe, and how faint unevenness grew into galaxies. */
/** Shares of matter and of light today, and the expansion rate, from the Planck spacecraft (2018). */
const MATTER = 0.311, LIGHT = 9.1e-5, DARK = 1 - MATTER - LIGHT, H0 = 67.7, HUBBLE_GYR = 977.79 / H0;
const E = (a: number): number => Math.sqrt(LIGHT / a ** 4 + MATTER / a ** 3 + DARK);
/** Size of the universe, against today, when it turned clear. */
export const CLEAR = 1 / 1090;
/** Degrees above absolute zero today. */
export const KELVIN = 2.7255;

const N = 2400, A0 = 1e-7, STEP = Math.log(1.2 / A0) / N;
const table = (() => {
  const age = [HUBBLE_GYR * (A0 * A0) / (2 * Math.sqrt(LIGHT))], light = [0], bend = [0];
  for (let i = 1; i <= N; i++) {
    const a = A0 * Math.exp((i - 0.5) * STEP), da = a * STEP, e = E(a);
    age.push(age[i - 1]! + (HUBBLE_GYR * da) / (a * e)); light.push(light[i - 1]! + (HUBBLE_GYR * da) / (a * a * e)); bend.push(bend[i - 1]! + da / (a * e) ** 3);
  }
  return { age, light, bend };
})();
const read = (t: readonly number[], a: number) => { const x = Math.log(Math.max(A0, a) / A0) / STEP, i = Math.min(N - 1, Math.floor(x)); return t[i]! + (t[i + 1]! - t[i]!) * (x - i); };
/** Billions of years after the start when everything was `a` times as far apart as now. */
export const ageAt = (a: number): number => read(table.age, a);
export const AGE = ageAt(1);
export function sizeAt(age: number): number { let [lo, hi] = [0, Math.log(1.2 / A0)]; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (ageAt(A0 * Math.exp(m)) < age) lo = m; else hi = m; } return A0 * Math.exp((lo + hi) / 2); }
/** How far away now, in billions of light-years, is whatever sent light when the universe was `a` of today's size? */
export const farNow = (a: number): number => read(table.light, 1) - read(table.light, a);
/** How far off it was when the light set out. */
export const farThen = (a: number): number => farNow(a) * a;
/** Growth of unevenness, 1 today. Before the universe turned clear only dark matter could clump, so this is rough there. */
export const growth = (a: number): number => (E(a) * read(table.bend, a)) / (E(1) * read(table.bend, 1));

/** Side of the box, millions of light-years as measured today. */
export const BOX = 330;
/** Share of the box's ripples kept, as waves across it. */
const WAVES = 9;
/** Power of unevenness on each scale, for cold dark matter (Bardeen and others 1986). `k` per megaparsec. */
export function power(k: number): number { const q = k / (MATTER * 0.677 ** 2) , t = (Math.log(1 + 2.34 * q) / (2.34 * q)) * (1 + 3.89 * q + (16.1 * q) ** 2 + (5.46 * q) ** 3 + (6.71 * q) ** 4) ** -0.25; return k ** 0.965 * t * t; }
function dice(seed: number): () => number { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Seeds { n: number; /** How far each point drifts by today, in box widths. */ drift: Float32Array; /** How crowded its surroundings would be today by simple growth; 0 is average. */ crowd: Float32Array }
/** Add up waves on an n by n by n grid, one direction at a time. */
function sum(re: Float64Array, im: Float64Array, w: number, n: number): Float32Array {
  const m = 2 * w + 1, c = new Float64Array(m * n), s = new Float64Array(m * n);
  for (let k = 0; k < m; k++) for (let x = 0; x < n; x++) { const p = (2 * Math.PI * (k - w) * x) / n; c[k * n + x] = Math.cos(p); s[k * n + x] = Math.sin(p); }
  // Each pass replaces the first direction by points and moves it to the back.
  let [r, i, d] = [re, im, [m, m, m] as number[]];
  for (let pass = 0; pass < 3; pass++) {
    const [d0, d1, d2] = d as [number, number, number], rr = new Float64Array(d1 * d2 * n), ii = new Float64Array(d1 * d2 * n);
    for (let k = 0; k < d0; k++) for (let q = 0; q < d1 * d2; q++) {
      const a = r[k * d1 * d2 + q]!, b = i[k * d1 * d2 + q]!;
      if (a === 0 && b === 0) continue;
      for (let x = 0; x < n; x++) { const C = c[k * n + x]!, S = s[k * n + x]!; rr[q * n + x]! += a * C - b * S; ii[q * n + x]! += a * S + b * C; }
    }
    [r, i, d] = [rr, ii, [d1, d2, n]];
  }
  return Float32Array.from(r);
}
/** A made-up patch of universe with the right mix of large and small ripples. The same seed gives the same patch. */
export function seeds(n: number, rough = 1.45, seed = 7): Seeds {
  const w = WAVES, m = 2 * w + 1, roll = dice(seed), f = Array.from({ length: 4 }, () => [new Float64Array(m ** 3), new Float64Array(m ** 3)] as const), dk = (2 * Math.PI) / (BOX / 3.26156);
  let total = 0;
  for (let x = 0; x < m; x++) for (let y = 0; y < m; y++) for (let z = 0; z < m; z++) {
    const [kx, ky, kz] = [x - w, y - w, z - w], k = Math.hypot(kx, ky, kz), at = (x * m + y) * m + z, a = Math.sqrt(-2 * Math.log(1 - roll())), p = 2 * Math.PI * roll();
    if (k === 0 || k > w + 0.01) continue;
    const s = Math.sqrt(power(k * dk)), [re, im] = [a * Math.cos(p) * s, a * Math.sin(p) * s];
    total += (re * re + im * im) / 2;
    f[3]![0][at] = re; f[3]![1][at] = im;
    [kx, ky, kz].forEach((c, i) => { const g = c / (k * k * 2 * Math.PI); f[i]![0][at] = -im * g; f[i]![1][at] = re * g; });
  }
  const scale = rough / Math.sqrt(total), [dx, dy, dz, crowd] = f.map(([r, i]) => sum(r, i, w, n).map((v) => v * scale)) as [Float32Array, Float32Array, Float32Array, Float32Array];
  const drift = new Float32Array(n ** 3 * 3);
  for (let i = 0; i < n ** 3; i++) { drift[i * 3] = dx[i]!; drift[i * 3 + 1] = dy[i]!; drift[i * 3 + 2] = dz[i]!; }
  return { n, drift, crowd };
}
/** Where a point of the grid is once things have grown this much, in box widths from its corner. */
export function placeOf(s: Seeds, i: number, grown: number): [number, number, number] {
  const n = s.n, q = [Math.floor(i / (n * n)), Math.floor(i / n) % n, i % n];
  return q.map((c, k) => ((((c + 0.5) / n + s.drift[i * 3 + k]! * grown) % 1) + 1) % 1) as [number, number, number];
}
