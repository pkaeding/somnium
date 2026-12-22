import { raDecToWorld } from '../core/frames';
import { AU_PER_LY, AU_PER_PC, DEG } from '../core/units';
import { scale, type Vec3 } from '../core/vec';
import type { TargetRef } from '../core/view';
import { DEEP, deepPos } from './deepsky';
import { LOCAL_ROWS } from './localrows';

/** Whose company it keeps: ours, Andromeda's, or its own. */
export type Family = 'mw' | 'm31' | 'free';
export interface SmallGalaxy {
  name: string;
  family: Family;
  type: 'sph' | 'irr' | 'ell';
  pos: Vec3;
  distLy: number;
  mag: number;
  /** Radius holding half the light, light-years. */
  halfLy: number;
  /** Light output in Suns. */
  suns: number;
}
export const SMALL_GALAXIES: readonly SmallGalaxy[] = LOCAL_ROWS.map(([name, family, type, ra, dec, mu, mag, rh]) => {
  const au = 10 ** (mu / 5 + 1) * AU_PER_PC;
  const distLy = au / AU_PER_LY;
  // One was too faint and ragged to measure; give it a typical size.
  return { name, family, type, pos: scale(raDecToWorld(ra, dec), au), distLy, mag, halfLy: rh === null ? 1000 : distLy * (rh / 60) * DEG, suns: 10 ** (0.4 * (4.83 - (mag - mu))) };
});

const TYPE = {
  sph: 'A dwarf spheroidal: a faint, loose ball of mostly old stars with hardly any gas left to make new ones.',
  irr: 'A dwarf irregular: small and shapeless, still with gas to make new stars.',
  ell: 'A dwarf elliptical: a smooth, rounded swarm of mostly old stars.',
} as const;
const MORE: Record<string, string> = {
  'Sagittarius Dwarf': 'It is being pulled apart by our galaxy, and its lost stars trail right round the sky.',
  'Fornax Dwarf': 'Small as it is, it has globular clusters of its own.',
  'Draco Dwarf': 'Its stars move far too fast for the matter we can see, so it must be nearly all dark matter.',
  'Barnard’s Galaxy': 'In 1925 Edwin Hubble used its pulsing stars to show that it lies far outside the Milky Way.',
  'Messier 32': 'Unusually small and dense. It may be the core of a bigger galaxy that Andromeda has stripped.',
  'IC 10': 'It is making stars furiously for its size, half hidden behind the dust of our own galaxy.',
};
const few = (n: number): string => { const x = Number(n.toPrecision(2)); return x >= 1e6 ? `${x / 1e6} million` : x.toLocaleString('en-US'); };
export function smallTarget(s: SmallGalaxy): Extract<TargetRef, { kind: 'point' }> {
  const au = s.distLy * AU_PER_LY;
  return {
    kind: 'point', name: s.name, pos: s.pos, min: s.halfLy * AU_PER_LY * 0.5,
    note: `${TYPE[s.type]} It shines like ${few(s.suns)} Suns. ${MORE[s.name] ?? ''} The position, size and brightness are measured; the picture is a plain glow.`.replace('  ', ' '),
    arrive: { dist: s.halfLy * AU_PER_LY * 9, yaw: Math.atan2(s.pos[2], -s.pos[0]), pitch: Math.asin(-s.pos[1] / au) },
  };
}

/** The four with proper portraits, so they can be counted and named with the rest. */
export const BIG_ONES: readonly { id: string; family: Family; pos: Vec3; distLy: number }[] =
  ([['lmc', 'mw'], ['smc', 'mw'], ['andromeda', 'm31'], ['triangulum', 'm31']] as const).map(([id, family]) => ({ id, family, pos: deepPos.get(id)!, distLy: DEEP(id).distLy }));
/** Galaxies closer than this to us, not counting our own. */
export const galaxiesWithin = (ly: number): number => [...SMALL_GALAXIES, ...BIG_ONES].filter((g) => g.distLy <= ly).length;
