import type { ExoSystem } from '../data/exoplanets';
import { j2000Days } from './clock';
import type { Spin } from './ephemeris';
import { raDecToWorld } from './frames';
import { AU_PER_PC, DEG } from './units';
import type { Vec3 } from './vec';
import { add, cross, norm, perpendicular, scale } from './vec';

export const exoOrigin = (s: ExoSystem): Vec3 => scale(raDecToWorld(s.ra, s.dec), s.distPc * AU_PER_PC);

/** Transiting systems are edge-on to us, so the orbit normal is perpendicular to the line of sight. */
export function exoNormal(s: ExoSystem): Vec3 {
  return perpendicular(raDecToWorld(s.ra, s.dec));
}
function onOrbit(s: ExoSystem, r: number, angle: number): Vec3 {
  const n = exoNormal(s);
  const x = perpendicular(n);
  const y = cross(n, x);
  return add(scale(x, r * Math.cos(angle)), scale(y, r * Math.sin(angle)));
}
/** Offset of a planet from its system's origin (AU). Periods are real; phases are not known here. */
export function exoPlanetOffset(s: ExoSystem, i: number, ms: number): Vec3 {
  const p = s.planets[i]!;
  return onOrbit(s, p.aAu, i * 2.4 + (2 * Math.PI * j2000Days(ms)) / p.periodDays);
}
export function exoStarOffset(s: ExoSystem, i: number, ms: number): Vec3 {
  const st = s.stars[i]!;
  if (!st.orbitAu) return [0, 0, 0];
  return onOrbit(s, st.orbitAu, st.phase! + (2 * Math.PI * j2000Days(ms)) / s.binaryPeriodDays!);
}
export function exoSpin(s: ExoSystem, ms: number): Spin {
  const pole = exoNormal(s);
  if (s.locked) return { pole, prime: norm(scale(exoPlanetOffset(s, s.home, ms), -1)) };
  // Tip the axis a little so the sky does not turn in the orbital plane exactly.
  const x = perpendicular(pole);
  const tilted = norm(add(scale(pole, Math.cos(20 * DEG)), scale(x, Math.sin(20 * DEG))));
  const e = perpendicular(tilted);
  const f = cross(tilted, e);
  const a = (2 * Math.PI * j2000Days(ms) * 24) / s.dayHours;
  return { pole: tilted, prime: add(scale(e, Math.cos(a)), scale(f, Math.sin(a))) };
}
