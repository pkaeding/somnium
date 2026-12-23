/** What the stars of a galaxy weigh, and what it takes to hold them. A simple Milky Way. Pure: no drawing. Units: kpc, km/s, Suns. */
const G = 4.30091e-6;
/** Stars in the middle, stars and gas in the disc. */
const BULGE = { mass: 1.1e10, size: 0.45 }, DISC = { mass: 5.6e10, a: 3.1, b: 0.3 }, GAS = { mass: 1.1e10, a: 6.5, b: 0.15 };
/** The unseen part: spread thin, thickest in the middle. */
const HALO = { scale: 15.5, density: 1.06e7 };
const disc = (d: typeof DISC, r: number): number => (G * d.mass * r * r) / (r * r + (d.a + d.b) ** 2) ** 1.5;
export const haloMass = (r: number): number => { const x = r / HALO.scale; return 4 * Math.PI * HALO.density * HALO.scale ** 3 * (Math.log(1 + x) - x / (1 + x)); };
/** Speed squared that each part can hold in a circle. */
const seen2 = (r: number): number => (G * BULGE.mass * r * r) / (r * r + BULGE.size ** 2) ** 1.5 + disc(DISC, r) + disc(GAS, r);
const dark2 = (r: number): number => (G * haloMass(r)) / r;
export const visible = (r: number): number => Math.sqrt(seen2(r));
/** `dark` is the share of the real amount of dark matter: 1 is right. */
export const speed = (r: number, dark = 1): number => Math.sqrt(seen2(r) + dark * dark2(r));
/** As measured from 23,000 red giants, 5 to 25 kpc from the middle: a straight line fits. */
export const measured = (r: number): number | null => (r < 5 || r > 25 ? null : 229 - 1.7 * (r - 8.2));
/** Share of the pull at a place that comes from things we can see. */
export const seenShare = (r: number): number => seen2(r) / (seen2(r) + dark2(r));
export const fit = (dark: number): number => { let s = 0, n = 0; for (let r = 5; r <= 25; r++) { s += (speed(r, dark) - measured(r)!) ** 2; n++; } return Math.sqrt(s / n); };
export const SEEN = BULGE.mass + DISC.mass + GAS.mass;
/** Millions of years to go round. */
export const lap = (r: number, dark = 1): number => (2 * Math.PI * r * 977.8) / speed(r, dark);

export interface Swarm { n: number; /** x, z in kpc and speeds in kpc per million years. */ x: Float32Array; z: Float32Array; vx: Float32Array; vz: Float32Array; y: Float32Array; old: Float32Array }
export function swarm(n: number, rnd: () => number): Swarm {
  const s: Swarm = { n, x: new Float32Array(n), z: new Float32Array(n), vx: new Float32Array(n), vz: new Float32Array(n), y: new Float32Array(n), old: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    const core = rnd() < 0.2; let r = 99; while (r > 24) r = core ? 0.25 + 1.6 * -Math.log(1 - rnd()) * 0.5 : -Math.log((1 - rnd()) * (1 - rnd())) * 3.6;
    const a = rnd() * 2 * Math.PI, v = speed(r) / 977.8;
    s.x[i] = r * Math.cos(a); s.z[i] = r * Math.sin(a); s.vx[i] = -v * Math.sin(a); s.vz[i] = v * Math.cos(a); s.y[i] = (rnd() - rnd()) * (core ? 1.1 * Math.exp(-r / 1.5) : 0.35); s.old[i] = core ? 1 : rnd() * 0.5;
  }
  return s;
}
const TABLE = 600, REACH = 60;
let table: { dark: number; pull: Float32Array } | null = null;
/** Carry every star on by `my` million years under the pull of what is there. */
export function advance(s: Swarm, my: number, dark: number): void {
  if (table?.dark !== dark) { const pull = new Float32Array(TABLE + 2); for (let i = 0; i < TABLE + 2; i++) { const r = Math.max(0.05, (i / TABLE) * REACH); pull[i] = (speed(r, dark) / 977.8) ** 2 / (r * r); } table = { dark, pull }; }
  const p = table.pull, steps = Math.max(1, Math.ceil(my / 0.8)), dt = my / steps;
  for (let k = 0; k < steps; k++) for (let i = 0; i < s.n; i++) {
    let x = s.x[i]! + (s.vx[i]! * dt) / 2, z = s.z[i]! + (s.vz[i]! * dt) / 2; const r = Math.hypot(x, z), q = Math.min(TABLE, (r / REACH) * TABLE), j = Math.floor(q), a = p[j]! + (p[j + 1]! - p[j]!) * (q - j);
    const vx = s.vx[i]! - a * x * dt, vz = s.vz[i]! - a * z * dt; s.vx[i] = vx; s.vz[i] = vz; s.x[i] = x + (vx * dt) / 2; s.z[i] = z + (vz * dt) / 2;
  }
}
/** Share of the stars now farther out than any began. */
export const strayed = (s: Swarm): number => { let n = 0; for (let i = 0; i < s.n; i++) if (s.x[i]! ** 2 + s.z[i]! ** 2 > 26 ** 2) n++; return n / s.n; };

/** Two clusters of galaxies that run through each other, at `t` from -1 (before) to 1 (as we see the Bullet Cluster now). Middles along x, stage units. */
export function crash(t: number): { dark: [number, number]; gas: [number, number]; hot: number } {
  const x = 2.1 * t, past = Math.max(0, t);
  // What we can't see, and the galaxies, slide on. The gas clouds meet, and drag.
  return { dark: [-0.75 * x, x], gas: [t < 0 ? -0.75 * x : -0.75 * 0.3 * x, t < 0 ? x : 0.45 * x], hot: Math.min(1, past * 4) };
}
