/** Stars of colliding galaxies: weightless specks pulled about by the moving galaxies of core/collision. kpc, km/s, million years. */
import { DEEP } from '../data/deepsky';
import { skyFrame } from './deepsky';
import { centre, SPAN, type Future } from './collision';
import { worldToGal } from './frames';
import { rng } from './galaxy';
import type { Vec3 } from './vec';

const G = 4.30092e-6, KMS = 1.0227e-3, SOFT2 = 400;
export const FRAME = 25;
export const FRAMES = SPAN / FRAME + 1;
const DT = 5;
interface Disc { n: number; scale: number; edge: number; bulge: number; axes: () => readonly [Vec3, Vec3, Vec3] }
const seen = (id: string) => (): [Vec3, Vec3, Vec3] => { const o = DEEP(id); return skyFrame(o.ra, o.dec, o.pa, o.incl, o.ccw).map(worldToGal) as [Vec3, Vec3, Vec3]; };
/** Real tilts and turning. Sizes are of the bright discs, rounded. */
export const DISCS: readonly Disc[] = [
  { n: 1800, scale: 4.5, edge: 19, bulge: 0.2, axes: () => [[1, 0, 0], [0, -1, 0], [0, 0, -1]] },
  { n: 2400, scale: 6.5, edge: 27, bulge: 0.22, axes: seen('andromeda') },
  { n: 420, scale: 2.6, edge: 9, bulge: 0, axes: seen('triangulum') },
  { n: 260, scale: 1.8, edge: 6, bulge: 0.1, axes: seen('lmc') },
];
export const STARS = DISCS.reduce((a, d) => a + d.n, 0);
/** Which galaxy each star began in. */
export const OWNER = Uint8Array.from(DISCS.flatMap((d, i) => Array<number>(d.n).fill(i)));

export class Stars {
  /** Positions at every FRAME: [time][star][xyz], about the shared centre of mass. */
  readonly frames = new Float32Array(FRAMES * STARS * 3);
  /** How many frames are ready. */
  ready = 0;
  private readonly p = new Float64Array(STARS * 3);
  private readonly v = new Float64Array(STARS * 3);
  private t = 0;
  private f: Future | null = null;

  begin(f: Future): void {
    this.f = f;
    this.t = 0;
    const r = rng(2024);
    let k = 0;
    DISCS.forEach((d, g) => {
      const c = centre(f, g, 0), c1 = centre(f, g, f.step), [X, Y, Z] = d.axes(), m = f.mass[g]!;
      const drift = c.map((x, i) => (c1[i]! - x) / f.step / KMS);
      for (let i = 0; i < d.n; i++, k++) {
        const round = r() < d.bulge;
        let R = Infinity;
        while (R > d.edge) R = round ? 0.35 * d.scale * Math.sqrt(-2 * Math.log(1 - r())) : -d.scale * Math.log((1 - r()) * (1 - r()));
        // Loose two-armed spiral: more stars near the arms.
        let a = r() * 2 * Math.PI;
        if (!round) a += 0.42 * Math.sin(2 * (a - 2.6 * Math.log(R + 1)));
        const speed = Math.sqrt((G * m * R * R) / (R * R + SOFT2) ** 1.5) * KMS;
        // Bulge stars circle in planes of every tilt.
        const tilt = round ? Math.acos(2 * r() - 1) : (r() - 0.5) * 0.08, turn = r() * 2 * Math.PI;
        const local = (x: number, y: number): Vec3 => { const u = x * Math.cos(turn) + y * Math.sin(turn), w = -x * Math.sin(turn) + y * Math.cos(turn), wy = w * Math.cos(tilt), z = w * Math.sin(tilt); return [u * Math.cos(turn) - wy * Math.sin(turn), u * Math.sin(turn) + wy * Math.cos(turn), z]; };
        const q = local(R * Math.cos(a), R * Math.sin(a)), s = local(-Math.sin(a) * speed, Math.cos(a) * speed);
        for (let j = 0; j < 3; j++) {
          this.p[k * 3 + j] = c[j]! + X[j]! * q[0] + Y[j]! * q[1] + Z[j]! * q[2];
          this.v[k * 3 + j] = (drift[j]! * KMS) + X[j]! * s[0] + Y[j]! * s[1] + Z[j]! * s[2];
        }
      }
    });
    this.frames.set(this.p, 0);
    this.ready = 1;
  }
  /** Work for about this many milliseconds. */
  advance(ms: number): void {
    if (!this.f) return;
    const until = performance.now() + ms;
    while (this.ready < FRAMES && performance.now() < until) {
      for (let s = 0; s < FRAME / DT; s++) this.step();
      this.frames.set(this.p, this.ready * STARS * 3);
      this.ready++;
    }
  }
  /** Drift half a step, pull, drift the other half. */
  private step(): void {
    const { p, v } = this;
    const f = this.f!, mid = this.t + DT / 2;
    const c = DISCS.map((_, g) => centre(f, g, mid)), gm = f.mass.map((m) => G * m * KMS * KMS * DT);
    for (let k = 0; k < p.length; k += 3) {
      const x = p[k]! + v[k]! * DT * 0.5, y = p[k + 1]! + v[k + 1]! * DT * 0.5, z = p[k + 2]! + v[k + 2]! * DT * 0.5;
      let ax = 0, ay = 0, az = 0;
      for (let g = 0; g < 4; g++) {
        const dx = c[g]![0] - x, dy = c[g]![1] - y, dz = c[g]![2] - z, r2 = dx * dx + dy * dy + dz * dz + SOFT2, w = gm[g]! / (r2 * Math.sqrt(r2));
        ax += dx * w; ay += dy * w; az += dz * w;
      }
      v[k]! += ax; v[k + 1]! += ay; v[k + 2]! += az;
      p[k] = x + v[k]! * DT * 0.5; p[k + 1] = y + v[k + 1]! * DT * 0.5; p[k + 2] = z + v[k + 2]! * DT * 0.5;
    }
    this.t += DT;
  }
}
