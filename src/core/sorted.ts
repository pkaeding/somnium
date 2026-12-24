/** Sorting real stars by heat and brightness: the Hertzsprung–Russell diagram. Pure: no drawing. */
import { bvToKelvin, magFrom, starDistPc, type StarCatalog } from './stars';
export const GROUPS = [{ id: 'near', label: 'The nearest stars' }, { id: 'seen', label: 'The stars you can see' }, { id: 'all', label: 'As many as we can draw' }] as const;
export type Group = (typeof GROUPS)[number]['id'];
export const NEAR_PC = 12, ALL_PC = 200;
/** Colours that `scripts/build-catalog.mjs` puts in when a star's own was never measured. Left out, or they draw false upright lines. */
const GUESSED = new Set([-0.3, -0.15, 0.1, 0.4, 0.6, 0.65, 1.1, 1.55, 2.2].map((v) => Math.round(v * 1000)));
export const measured = (bv: number): boolean => !GUESSED.has(Math.round(bv * 1000));
export function pickStars(c: StarCatalog, group: Group, cap = 24000): number[] {
  const out: number[] = [];
  for (let i = 0; i < c.count; i++) {
    const d = starDistPc(c, i); if (!(d > 0.01) || d > (group === 'near' ? NEAR_PC : group === 'all' ? ALL_PC : 1500) || !measured(c.bv[i]!) || c.bv[i]! < -0.4 || c.bv[i]! > 2.2) continue;
    if (group === 'seen' && magFrom(c, i, [0, 0, 0]) > 6.5) continue;
    out.push(i);
  }
  const every = Math.ceil(out.length / cap); return out.filter((_, k) => k % every === 0);
}
/** Place on the diagram, -1 to 1: hot on the left, bright at the top. */
export const across = (kelvin: number): number => Math.max(-1.05, Math.min(1.05, 1 - (2 * Math.log(kelvin / 2700)) / Math.log(25000 / 2700)));
export const height = (absMag: number): number => 1 - (2 * (absMag + 7)) / 23;
export type Kind = 'main' | 'giant' | 'white';
/** Which crowd a star belongs to. A rough cut along the main band. */
export function kindOf(absMag: number, bv: number): Kind { const band = 5.8 * bv + 1.1 + (bv > 1.35 ? 6 * (bv - 1.35) : 0); return absMag > band + 5.5 ? 'white' : absMag < band - 2.4 && bv > 0.35 ? 'giant' : 'main'; }
export const shares = (c: StarCatalog, list: readonly number[]): Record<Kind, number> => { const n = { main: 0, giant: 0, white: 0 }; for (const i of list) n[kindOf(c.absMag[i]!, c.bv[i]!)]++; const t = Math.max(1, list.length); return { main: n.main / t, giant: n.giant / t, white: n.white / t }; };
export const heat = (c: StarCatalog, i: number): number => bvToKelvin(c.bv[i]!);
