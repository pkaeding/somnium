/** Shapes, orientations and visibility of nebulae, clusters and galaxies. */
import { raDecToWorld } from './frames';
import { rng } from './galaxy';
import { AU_PER_LY, AU_PER_PC, DEG } from './units';
import { apparentMag, starDistPc, starPos, type StarCatalog } from './stars';
import { addScaled, angle, cross, scale, type Vec3 } from './vec';

/**
 * Local axes in world coordinates for something seen from the Sun.
 * x: along position angle `pa` (degrees, north through east), in the plane of the sky.
 * z: the spin axis. y completes the set, so a disc turning about z carries x toward y.
 * For a galaxy, `pa` is the receding end of the long axis and `ccw` the turn seen on the
 * sky; with the inclination these fix which side is nearer.
 */
export function skyFrame(ra: number, dec: number, pa = 0, incl = 0, ccw = true): [Vec3, Vec3, Vec3] {
  const away = raDecToWorld(ra, dec);
  const north = raDecToWorld(ra, dec + 90);
  const east = raDecToWorld(ra + 90, 0);
  const at = (a: number) => addScaled(scale(north, Math.cos(a * DEG)), east, Math.sin(a * DEG));
  const x = at(pa);
  const y = addScaled(scale(at(pa + (ccw ? 90 : -90)), Math.cos(incl * DEG)), away, Math.sin(incl * DEG));
  return [x, y, cross(x, y)];
}

/** Magnitude of a fuzzy patch, marked down for being spread out. Tuned to what people report seeing. */
export function smudgeMag(mag: number, angularRadius: number): number {
  return mag + 1.25 * Math.log10(1 + (angularRadius / (0.25 * DEG)) ** 2);
}
/** 0 (not there) to 1 (obvious) for the naked eye under a sky with this limit. */
export function smudgeVisibility(mag: number, angularRadius: number, limitMag: number): number {
  const x = Math.min(1, Math.max(0, (limitMag - smudgeMag(mag, angularRadius) + 0.5) / 4));
  return x * x * (3 - 2 * x);
}
/** 0 as seen from far off, 1 when close enough to deserve a long exposure. `d` is distance over radius. */
export function closeness(d: number): number {
  const x = Math.min(1, Math.max(0, Math.log(9 / d) / Math.log(9 / 4)));
  return x * x * (3 - 2 * x);
}

/** King's (1962) space density of a star cluster, unnormalised. All lengths share a unit; `rt` is the edge. */
export function kingDensity(r: number, rc: number, rt: number): number {
  if (r >= rt) return 0;
  const z = Math.sqrt((1 + (r / rc) ** 2) / (1 + (rt / rc) ** 2));
  return (Math.acos(z) / z - Math.sqrt(1 - z * z)) / (z * z);
}
/** Star positions drawn from a King profile, 3 per star. */
export function sampleKing(n: number, rc: number, rt: number, seed = 1): Float32Array {
  // Tabulate the enclosed mass on a log grid, then invert it.
  const M = 600;
  const lo = Math.log(rc * 0.01);
  const step = (Math.log(rt) - lo) / M;
  const cum = [0];
  for (let i = 1; i <= M; i++) {
    const r = Math.exp(lo + (i - 0.5) * step);
    cum.push(cum[i - 1]! + kingDensity(r, rc, rt) * r ** 3 * step);
  }
  const rand = rng(seed);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const want = rand() * cum[M]!;
    let a = 0;
    let b = M;
    while (b - a > 1) { const m = (a + b) >> 1; if (cum[m]! < want) a = m; else b = m; }
    const r = Math.exp(lo + (a + (want - cum[a]!) / (cum[b]! - cum[a]!)) * step);
    const ct = 2 * rand() - 1;
    const f = 2 * Math.PI * rand();
    const st = r * Math.sqrt(1 - ct * ct);
    out.set([st * Math.cos(f), st * Math.sin(f), r * ct], i * 3);
  }
  return out;
}

/** A disc galaxy in units of its radius. Also handed to the shader, so the stars sit on the glowing arms. */
export interface SpiralLook {
  arms: number;
  /** Degrees; larger is more open. */
  pitch: number;
  /** Radius of the central bulge, and its brightness. */
  bulge: number;
  bulgeLum: number;
  /** Radial scale length of the disc. */
  scale: number;
  /** Radius of a bright ring of young stars, or 0. */
  ring: number;
  /** 0 smooth and continuous arms, 1 torn into patches. */
  ragged: number;
}
/** 0..1 closeness to an arm. Arms trail: they wind backward as they go out, with the disc turning toward +phi. */
export function spiralArm(x: number, y: number, s: SpiralLook): number {
  const r = Math.max(0.02, Math.hypot(x, y));
  const c = 0.5 + 0.5 * Math.cos(s.arms * (Math.atan2(y, x) + Math.log(r) / Math.tan(s.pitch * DEG)));
  const ring = s.ring > 0 ? Math.exp(-(((r - s.ring) / 0.06) ** 2)) : 0;
  return Math.max(c ** 3, ring);
}
export function sampleSpiral(n: number, s: SpiralLook, seed = 1): { position: Float32Array; young: Float32Array } {
  const rand = rng(seed);
  const position = new Float32Array(n * 3);
  const young = new Float32Array(n);
  for (let i = 0; i < n;) {
    const r = -Math.log((1 - rand()) * (1 - rand())) * s.scale;
    const f = 2 * Math.PI * rand();
    const [x, y] = [r * Math.cos(f), r * Math.sin(f)];
    if (r > 1) continue;
    const arm = spiralArm(x, y, s);
    if (rand() > (0.3 + arm) / 1.3) continue;
    young[i] = rand() < arm * Math.min(1, r / (s.bulge * 2 + 0.01)) ? 1 : 0;
    const h = young[i] ? 0.006 : 0.018;
    position.set([x, y, (rand() < 0.5 ? -1 : 1) * -Math.log(1 - rand()) * h], i * 3);
    i++;
  }
  return { position, young };
}

/**
 * Two clusters the catalogue gets wrong. Its distances come from Hipparcos, which put the
 * Pleiades about 60 light-years too near, and whose errors smear both clusters along our
 * line of sight. Move the members to the accepted distance and depth, keeping how bright they look.
 */
export const CLUSTER_FIXES = [
  { id: 'pleiades', ra: 56.66, dec: 24.18, radius: 1.3, from: [320, 485], to: 444, depth: 7 },
  { id: 'beehive', ra: 130.1, dec: 19.98, radius: 1.2, from: [450, 760], to: 610, depth: 9 },
] as const;
export function fixClusters(c: StarCatalog): number {
  let moved = 0;
  for (const k of CLUSTER_FIXES) {
    const centre = raDecToWorld(k.ra, k.dec);
    const [lo, hi] = k.from;
    for (let i = 0; i < c.count; i++) {
      const pc = starDistPc(c, i);
      const ly = (pc * AU_PER_PC) / AU_PER_LY;
      if (ly < lo || ly > hi || angle(starPos(c, i), centre) > k.radius * DEG) continue;
      const seen = apparentMag(c.absMag[i]!, pc);
      const to = k.to + ((ly - (lo + hi) / 2) / ((hi - lo) / 2)) * k.depth;
      for (let j = 0; j < 3; j++) {
        c.position[i * 3 + j]! *= to / ly;
        // Speeds came from angle times distance, so they scale too: the drift across our sky stays as measured.
        if (i * 3 + j < c.velocity.length) c.velocity[i * 3 + j]! *= to / ly;
      }
      c.absMag[i] = seen - apparentMag(0, (to * AU_PER_LY) / AU_PER_PC);
      moved++;
    }
  }
  return moved;
}
