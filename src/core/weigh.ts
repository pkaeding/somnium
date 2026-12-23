/** Weighing worlds by what goes round them. Pure: no drawing. */
import { DEG } from './units';
import type { Vec3 } from './vec';

const G = 6.6743e-11;
export const EARTH_KG = 5.972e24, SUN_KG = 1.989e30;
export interface Mover { name: string; /** Distance, km, and time round, days. */ far: number; days: number; color: string }
export interface System { id: string; name: string; body: 'earth' | 'mars' | 'jupiter' | 'saturn' | 'sun' | 'hole'; round: readonly Mover[]; /** What spacecraft and the rest say, kg. */ known: number }
const AU = 149597870.7;
export const SYSTEMS: readonly System[] = [
  { id: 'jupiter', name: 'Jupiter', body: 'jupiter', known: 1.898e27, round: [{ name: 'Io', far: 421800, days: 1.769, color: '#f0c15a' }, { name: 'Europa', far: 671100, days: 3.551, color: '#8fc7ff' }, { name: 'Ganymede', far: 1070400, days: 7.155, color: '#ff9e61' }, { name: 'Callisto', far: 1882700, days: 16.69, color: '#b9a7e8' }] },
  { id: 'earth', name: 'Earth', body: 'earth', known: EARTH_KG, round: [{ name: 'The Moon', far: 384748, days: 27.322, color: '#d8d8d8' }] },
  { id: 'mars', name: 'Mars', body: 'mars', known: 6.417e23, round: [{ name: 'Phobos', far: 9376, days: 0.31891, color: '#d9b48a' }, { name: 'Deimos', far: 23463, days: 1.2624, color: '#c9c0b0' }] },
  { id: 'saturn', name: 'Saturn', body: 'saturn', known: 5.683e26, round: [{ name: 'Enceladus', far: 238040, days: 1.3702, color: '#e8f4ff' }, { name: 'Rhea', far: 527070, days: 4.5175, color: '#c9c0b0' }, { name: 'Titan', far: 1221870, days: 15.945, color: '#f0b45a' }] },
  { id: 'sun', name: 'The Sun', body: 'sun', known: SUN_KG, round: [{ name: 'Mercury', far: 0.3871 * AU, days: 87.969, color: '#b5aba0' }, { name: 'Venus', far: 0.7233 * AU, days: 224.7, color: '#f0dca8' }, { name: 'Earth', far: AU, days: 365.256, color: '#7fb4ff' }, { name: 'Mars', far: 1.5237 * AU, days: 686.98, color: '#ff8a5c' }] },
];
/** The whole trick: distance cubed, over time squared. */
export const weigh = (m: Pick<Mover, 'far' | 'days'>): number => (4 * Math.PI ** 2 * (m.far * 1000) ** 3) / (G * (m.days * 86400) ** 2);
/** Days to go round if the middle weighed something else. */
export const wouldTake = (m: Mover, kg: number): number => m.days * Math.sqrt(weigh(m) / kg);

/** Stars circling the black hole in the middle of the galaxy. Size of path in thousandths of a second of arc; angles in degrees. */
export interface HoleStar { name: string; a: number; e: number; years: number; near: number; tilt: number; node: number; peri: number; color: string }
export const HOLE_STARS: readonly HoleStar[] = [
  { name: 'S2', a: 125.4, e: 0.8847, years: 16.05, near: 2018.38, tilt: 134.2, node: 228.1, peri: 66.1, color: '#8fc7ff' },
  { name: 'S38', a: 141.6, e: 0.8201, years: 19.2, near: 2003.19, tilt: 171.1, node: 101.1, peri: 18, color: '#f0c15a' },
  { name: 'S55', a: 107.8, e: 0.7209, years: 12.8, near: 2009.34, tilt: 150.1, node: 325.5, peri: 331.5, color: '#ff9e61' },
];
export const HOLE_PC = 8277;
/** Thousandths of a second of arc to km at that distance. */
export const masKm = (mas: number): number => (mas / 1000) * HOLE_PC * AU;
export const holeKg = (s: HoleStar): number => weigh({ far: masKm(s.a), days: s.years * 365.25 });
/** Where it is seen against the sky, in thousandths of a second: east, north, and toward us; and its speed, km/s. */
export function holeStar(s: HoleStar, year: number): { at: Vec3; speed: number; far: number } {
  const M = (2 * Math.PI * (((year - s.near) / s.years) % 1)); let E = M + s.e * Math.sin(M); for (let i = 0; i < 40; i++) E -= (E - s.e * Math.sin(E) - M) / (1 - s.e * Math.cos(E));
  const x = s.a * (Math.cos(E) - s.e), y = s.a * Math.sqrt(1 - s.e ** 2) * Math.sin(E), [O, w, i] = [s.node * DEG, s.peri * DEG, s.tilt * DEG], r = s.a * (1 - s.e * Math.cos(E));
  const u = x * Math.cos(w) - y * Math.sin(w), v = x * Math.sin(w) + y * Math.cos(w);
  return { at: [u * Math.sin(O) + v * Math.cos(O) * Math.cos(i), u * Math.cos(O) - v * Math.sin(O) * Math.cos(i), v * Math.sin(i)], far: r, speed: Math.sqrt(G * holeKg(s) * (2 / (masKm(r) * 1e3) - 1 / (masKm(s.a) * 1e3))) / 1000 };
}
export const inWords = (kg: number): string => { const e = kg / EARTH_KG, s = kg / SUN_KG, n = (v: number) => Number(v.toPrecision(3)).toLocaleString('en-US'); return s > 1e5 ? `${(s / 1e6).toFixed(1)} million Suns` : s > 0.02 ? `${n(s)} Suns, or ${n(e)} Earths` : `${n(e)} Earths`; };
