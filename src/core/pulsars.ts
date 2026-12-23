/** Spinning dead stars: how fast, how they sound, and how they mark our place on the Voyager record. */
import { DEG } from './units';
import type { Vec3 } from './vec';

export interface Pulsar { id: string; name: string; /** Seconds for one turn. */ period: number; text: string; /** Two flashes a turn, one from each beam. */ twice?: true }
export const PULSARS: readonly Pulsar[] = [
  { id: 'first', name: 'The first one found', period: 1.3373, text: 'Jocelyn Bell Burnell, then a student, spotted it in 1967 as a smudge on a paper chart. It was so regular that the team nicknamed it LGM-1, for “little green men”.' },
  { id: 'vela', name: 'Vela', period: 0.08933, text: 'Left by a star that exploded about 11,000 years ago. People may have seen it happen.' },
  { id: 'crab', name: 'The Crab', period: 0.0339, twice: true, text: 'Left by the explosion that people in China wrote down in the year 1054. It makes the whole Crab Nebula glow.' },
  { id: 'fast', name: 'The fastest known', period: 0.00139595, text: 'PSR J1748−2446ad. It is as wide as a city, and turns faster than a kitchen blender. A companion star spun it up by pouring gas onto it.' },
  { id: 'slow', name: 'One of the slowest', period: 75.886, text: 'PSR J0901−4046, found in 2020. By the usual rules it should have gone quiet long ago. A few slower ones have since been claimed.' },
];
export const RADIUS_KM = 12;
export const spinHz = (p: Pulsar): number => 1 / p.period;
/** Speed of the ground at its equator, as a share of the speed of light. */
export const rim = (p: Pulsar): number => (2 * Math.PI * RADIUS_KM) / p.period / 299792.458;

/** The angle between the way the star spins and the way it shines, and how far from its pole we are. */
export const TILT = 50 * DEG;
export const BEAM = 9 * DEG;
/** Where one beam points after `turn` turns, if the spin axis is up (y). Our direction is along x, tipped to `seen` from the pole. */
export function beam(turn: number, sign: 1 | -1 = 1): Vec3 {
  const a = turn * 2 * Math.PI, s = Math.sin(TILT);
  return [sign * s * Math.cos(a), sign * Math.cos(TILT), sign * s * Math.sin(a)];
}
/** Which way we are, from `seen` radians off the spin pole. */
export const us = (seen: number): Vec3 => [Math.sin(seen), Math.cos(seen), 0];
/** How bright it looks from there, 0 to 1. */
export function flash(turn: number, seen: number): number {
  const u = us(seen);
  let best = 0;
  for (const s of [1, -1] as const) { const b = beam(turn, s), off = Math.acos(Math.max(-1, Math.min(1, b[0] * u[0] + b[1] * u[1] + b[2] * u[2]))); best = Math.max(best, Math.exp(-((off / BEAM) ** 2) * 2)); }
  return best;
}

export const RATE = 44100;
/** A few seconds of clicks, one for every flash. Fast ones run together into a note. */
export function clicks(p: Pulsar, seconds = 4): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(seconds * RATE)), width = Math.min(0.0022, p.period * 0.05), ring = 1300;
  const add = (at: number, loud: number) => {
    const from = Math.max(0, Math.floor((at - width * 4) * RATE)), to = Math.min(out.length, Math.ceil((at + width * 4) * RATE));
    for (let i = from; i < to; i++) { const t = i / RATE - at; out[i]! += loud * Math.exp(-((t / width) ** 2)) * (p.period > 0.02 ? Math.cos(2 * Math.PI * ring * t) : 1); }
  };
  for (let k = 0; k * p.period < seconds; k++) { add((k + 0.05) * p.period, 1); if (p.twice) add((k + 0.45) * p.period, 0.55); }
  let mean = 0;
  for (const v of out) mean += v / out.length;
  let peak = 1e-9;
  for (let i = 0; i < out.length; i++) { out[i]! -= mean; const edge = Math.min(1, i / 400, (out.length - 1 - i) / 4000); out[i]! *= edge; peak = Math.max(peak, Math.abs(out[i]!)); }
  for (let i = 0; i < out.length; i++) out[i]! *= 0.4 / peak;
  return out;
}

export interface Beacon { name: string; /** Seconds, as engraved. */ period: number; l: number; b: number; /** Length of its line, with the galactic centre at 100. */ reach: number }
/** The fourteen on the Pioneer plaques and Voyager records, as read off the engraving by W. R. Johnston. */
export const MAP: readonly Beacon[] = ([
  ['B1727−47', 0.8296830003, 342.57, -7.67, 27], ['B1451−68', 0.2633767643, 313.87, -8.54, 2], ['B1240−64', 0.3880000002, 302.05, -1.53, 56], ['Vela', 0.0892187481, 263.55, -2.79, 15],
  ['B0950+08', 0.2530650432, 228.91, 43.7, 1], ['B0823+26', 0.5306595992, 196.96, 31.74, 2], ['The Crab', 0.0331296448, 184.56, -5.78, 18], ['B0525+21', 3.7454907997, 183.86, -6.9, 11],
  ['B0329+54', 0.7145186427, 145, -1.22, 7], ['B2217+47', 0.538467378, 98.38, -7.6, 10], ['B2016+28', 0.5579533903, 68.1, -3.98, 3], ['B1933+16', 0.35873542, 52.44, -2.09, 40],
  ['B1929+10', 0.2265170382, 47.38, -3.88, 1], ['B1642−03', 0.3876887792, 14.11, 26.06, 4],
] as const).map(([name, period, l, b, reach]) => ({ name, period, l, b, reach }));
/** The map's unit of time: the flip of a hydrogen atom, 1420.405751 million times a second. */
export const HYDROGEN = 1420405751.768;
/** The number engraved along a line, in ones and zeros, `|` for one and `–` for zero. */
export const engraved = (b: Beacon): string => Math.round(b.period * HYDROGEN).toString(2).replaceAll('1', '|').replaceAll('0', '–');
/** Seconds longer the Crab's turn gets each year, so its line gives away the date as well as the place. */
export const CRAB_SLOWS = 4.2e-13 * 3.156e7;
export const crabIn = (year: number): number => 0.0331296448 + (year - 1970.5) * CRAB_SLOWS;
