/**
 * Tides on an Earth covered by deep, still water that answers at once (the "equilibrium" tide).
 * It gets the causes, the rhythm and the spring/neap cycle right. Real coasts and sea beds then
 * change the height and the hour enormously, which this does not attempt.
 */
import { BODY } from '../data/bodies';
import { position } from './ephemeris';
import { surfaceNormal } from './observer';
import type { Spin } from './ephemeris';
import { kmToAu } from './units';
import { add, addScaled, dot, len, norm, scale, sub, type Vec3 } from './vec';

export type Puller = 'moon' | 'sun';
export const BOTH: readonly Puller[] = ['moon', 'sun'];
const R = BODY.earth.radiusKm;

/** Direction from Earth, and height in metres that the sea would stand under the puller, above its mean. */
export function pull(id: Puller, ms: number): { dir: Vec3; height: number } {
  const v = sub(position(id, ms), position('earth', ms));
  return { dir: norm(v), height: R * 1000 * (BODY[id].gm / BODY.earth.gm) * (kmToAu(R) / len(v)) ** 3 };
}
/** Sea height in metres at a point given by its outward direction. */
export function seaHeight(up: Vec3, ms: number, pullers: readonly Puller[] = BOTH): number {
  return pullers.reduce((h, id) => { const p = pull(id, ms); return h + p.height * (1.5 * dot(up, p.dir) ** 2 - 0.5); }, 0);
}
/**
 * What is left of the pull at the surface after taking away the pull on Earth's centre.
 * In the same metres as `pull`: twice the height straight up under the Moon, once inward at the sides.
 */
export function stretch(up: Vec3, ms: number, pullers: readonly Puller[] = BOTH): Vec3 {
  return pullers.reduce<Vec3>((a, id) => { const p = pull(id, ms); return add(a, scale(addScaled(scale(up, -1), p.dir, 3 * dot(up, p.dir)), p.height)); }, [0, 0, 0]);
}

export interface TideDay { range: number; highs: number[] }
/** High waters and the gap between highest and lowest over the next lunar day at a place. */
export function tideDay(ms: number, spinAt: (ms: number) => Spin, lat: number, lon: number, pullers: readonly Puller[] = BOTH): TideDay {
  const STEP = 600000;
  const h = Array.from({ length: 152 }, (_, i) => { const t = ms + (i - 1) * STEP; return seaHeight(surfaceNormal(spinAt(t), lat, lon), t, pullers); });
  const highs: number[] = [];
  for (let i = 1; i < h.length - 1; i++) if (h[i]! > h[i - 1]! && h[i]! >= h[i + 1]!) highs.push(ms + (i - 1) * STEP);
  return { range: Math.max(...h) - Math.min(...h), highs };
}
