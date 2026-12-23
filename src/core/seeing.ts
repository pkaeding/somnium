/** Starlight after a trip through moving air: twinkling, blur, and how a bending mirror takes it away. Pure: no drawing. */
import { dice } from './made';

/** Thickness of air looked through, against straight up. */
export const airmass = (alt: number): number => 1 / (Math.sin((alt * Math.PI) / 180) + 0.50572 * (alt + 6.07995) ** -1.6364);
/** Typical size of the flicker, as a share of the light: by eye, for a point. A planet's many points average out. */
export const flicker = (alt: number, planet: boolean): number => Math.min(0.75, 0.13 * airmass(alt) ** 1.4) * (planet ? 0.12 : 1);
/** A smooth random wander, about -1.5 to 1.5, that changes some eight times a second. */
export function wander(t: number, seed: number): number { let s = 0; for (let k = 0; k < 6; k++) { const f = 3.1 * 1.47 ** k; s += Math.sin(t * f * 2 * Math.PI * 0.55 + seed * (k + 1) * 12.9898 + 5 * Math.sin(t * 0.7 + k * 1.3 + seed)) / 1.25 ** k; } return s / 2.4; }
/** Brightness now, 1 on average. */
export const glint = (t: number, alt: number, planet: boolean, seed: number): number => Math.exp(flicker(alt, planet) * wander(t, seed) - flicker(alt, planet) ** 2 / 2);

/** Smallest patch of steady air, metres, for a blur this wide in seconds of arc. */
export const patch = (blur: number): number => (0.98 * 0.55e-6) / (blur / 206265);
/** Finest detail a mirror can show with no air in the way, seconds of arc. */
export const sharpest = (metres: number): number => ((1.22 * 0.55e-6) / metres) * 206265;

export const N = 128;
/** A sheet of wrinkled air that repeats at its edges: the delay of light, in radians, with the measured rule for how wrinkles of each size compare. */
function sheet(seed: number): Float32Array {
  const re = new Float32Array(SHEET * SHEET), im = new Float32Array(SHEET * SHEET), d = dice(seed * 7919 + 11), H = SHEET / 2;
  for (let i = 0; i < 9; i++) d();
  for (let y = 0; y < SHEET; y++) for (let x = 0; x < SHEET; x++) {
    const kx = x < H ? x : x - SHEET, ky = y < H ? y : y - SHEET, k = Math.hypot(kx, ky); if (!k) continue;
    const a = k ** (-11 / 6), r = Math.sqrt(-2 * Math.log(1 - d())), th = 2 * Math.PI * d(); re[y * SHEET + x] = a * r * Math.cos(th); im[y * SHEET + x] = a * r * Math.sin(th);
  }
  fft2(re, im, SHEET);
  // Scale so that points one patch apart differ as the rule says: 6.88 rad² there, with one cell a sixteenth of a patch here.
  let s = 0; const gap = 4; for (let i = 0; i < SHEET * SHEET; i++) { const j = (i % SHEET) + gap < SHEET ? i + gap : i + gap - SHEET; s += (re[i]! - re[j]!) ** 2; }
  const now = s / (SHEET * SHEET), want = 6.88 * (gap / CELLS) ** (5 / 3), g = Math.sqrt(want / now); for (let i = 0; i < re.length; i++) re[i]! *= g;
  return re;
}
const SHEET = 256, CELLS = 16;
let sheets: Float32Array[] | null = null;
/** Delay at a place on the ground, in patches, as the wind blows two sheets over. */
export function delay(x: number, y: number, t: number): number {
  sheets ??= [sheet(1), sheet(2)];
  const at = (s: Float32Array, u: number, v: number) => { u = ((u * CELLS) % SHEET + SHEET) % SHEET; v = ((v * CELLS) % SHEET + SHEET) % SHEET; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, I = (i + 1) % SHEET, J = (j + 1) % SHEET; return (s[j * SHEET + i]! * (1 - a) + s[j * SHEET + I]! * a) * (1 - b) + (s[J * SHEET + i]! * (1 - a) + s[J * SHEET + I]! * a) * b; };
  return Math.SQRT1_2 * (at(sheets[0]!, x + t, y + 0.23 * t) + at(sheets[1]!, x - 0.37 * t + 3.1, y + 0.81 * t));
}
export function fft(re: Float32Array, im: Float32Array, from: number, step: number, n: number): void {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = from + i * step, q = from + j * step; [re[p], re[q]] = [re[q]!, re[p]!]; [im[p], im[q]] = [im[q]!, im[p]!]; } }
  for (let l = 2; l <= n; l <<= 1) { const w = (-2 * Math.PI) / l, cr = Math.cos(w), ci = Math.sin(w); for (let i = 0; i < n; i += l) { let [ur, ui] = [1, 0]; for (let k = 0; k < l / 2; k++) { const p = from + (i + k) * step, q = p + (l / 2) * step, a = re[q]! * ur - im[q]! * ui, b = re[q]! * ui + im[q]! * ur; re[q] = re[p]! - a; im[q] = im[p]! - b; re[p]! += a; im[p]! += b; [ur, ui] = [ur * cr - ui * ci, ur * ci + ui * cr]; } } }
}
export function fft2(re: Float32Array, im: Float32Array, n: number): void { for (let y = 0; y < n; y++) fft(re, im, y * n, 1, n); for (let x = 0; x < n; x++) fft(re, im, x, n, n); }

export interface Shot { /** Share of full sharpness the brightest point keeps. */ strehl: number; /** Brightness, perfect peak = 1; the middle is at N/2, N/2. */ light: Float32Array }
/** Width of the mirror in cells: enough for its wrinkles, and few enough that a small mirror's big blob fills the picture. */
export const across = (metres: number, blur: number): number => { const w = metres / patch(blur); return w < 2 ? 12 : w < 8 ? 24 : 48; };
/** Seconds of arc in one cell of the picture. */
export const cellSize = (metres: number, blur: number): number => ((0.55e-6 / metres) * 206265 * across(metres, blur)) / N;
/** One very short picture of a star. `fix` levels the light with a mirror that has about one push-rod to a patch, or finer. */
export function picture(metres: number, blur: number, t: number, fix: boolean, air = true): Shot {
  const re = new Float32Array(N * N), im = new Float32Array(N * N), wide = metres / patch(blur), ACROSS = across(metres, blur), R = ACROSS / 2, ph = new Float32Array(ACROSS * ACROSS); let n = 0;
  if (air) for (let y = 0; y < ACROSS; y++) for (let x = 0; x < ACROSS; x++) ph[y * ACROSS + x] = delay((x / ACROSS) * wide, (y / ACROSS) * wide, t);
  if (air && fix) {
    // The mirror copies the wrinkles as they were a moment ago, at the points where it is pushed, and takes them off.
    const rods = Math.min(ACROSS / 2, Math.max(2, Math.ceil(wide * 1.6))), old = new Float32Array((rods + 1) ** 2), late = 0.035; for (let j = 0; j <= rods; j++) for (let i = 0; i <= rods; i++) old[j * (rods + 1) + i] = delay((i / rods) * wide, (j / rods) * wide, t - late);
    for (let y = 0; y < ACROSS; y++) for (let x = 0; x < ACROSS; x++) { const u = (x / ACROSS) * rods, v = (y / ACROSS) * rods, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = rods + 1; ph[y * ACROSS + x]! -= (old[j * w + i]! * (1 - a) + old[j * w + i + 1]! * a) * (1 - b) + (old[(j + 1) * w + i]! * (1 - a) + old[(j + 1) * w + i + 1]! * a) * b; }
  }
  for (let y = 0; y < ACROSS; y++) for (let x = 0; x < ACROSS; x++) { const r = Math.hypot(x + 0.5 - R, y + 0.5 - R); if (r > R || r < R * 0.14) continue; const s = (x + y) % 2 ? -1 : 1, p = ph[y * ACROSS + x]!; re[y * N + x] = s * Math.cos(p); im[y * N + x] = s * Math.sin(p); n++; }
  fft2(re, im, N); const light = new Float32Array(N * N); let top = 0; for (let i = 0; i < light.length; i++) { const v = (re[i]! ** 2 + im[i]! ** 2) / (n * n); light[i] = v; if (v > top) top = v; }
  return { light, strehl: top };
}
