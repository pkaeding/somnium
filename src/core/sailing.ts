/** Finding your way by the stars alone, as Pacific navigators did and do. */
import { Rotation_EQJ_EQD, RotateVector, Vector, MakeTime } from 'astronomy-engine';
import { spin } from './ephemeris';
import { raDecToWorld } from './frames';
import { altAz, localFrame } from './observer';
import { DEG } from './units';
import { cross, dot, type Vec3 } from './vec';

export interface Guide { id: string; name: string; also?: string; ra: number; dec: number }
/** J2000 places. Hawaiian names are those used by the Polynesian Voyaging Society. */
export const GUIDES = {
  polaris: { id: 'polaris', name: 'Polaris', also: 'Hōkūpaʻa', ra: 37.955, dec: 89.264 },
  arcturus: { id: 'arcturus', name: 'Arcturus', also: 'Hōkūleʻa', ra: 213.915, dec: 19.182 },
  gacrux: { id: 'gacrux', name: 'Gacrux', ra: 187.791, dec: -57.113 },
  acrux: { id: 'acrux', name: 'Acrux', ra: 186.65, dec: -63.099 },
} as const satisfies Record<string, Guide>;
/** Bright stars whose rising and setting points mark the horizon. */
export const RISERS: readonly Guide[] = [
  { id: 'sirius', name: 'Sirius', ra: 101.287, dec: -16.716 }, { id: 'canopus', name: 'Canopus', ra: 95.988, dec: -52.696 },
  { id: 'vega', name: 'Vega', ra: 279.235, dec: 38.784 }, { id: 'capella', name: 'Capella', ra: 79.172, dec: 45.998 }, { id: 'rigel', name: 'Rigel', ra: 78.634, dec: -8.202 },
  { id: 'altair', name: 'Altair', ra: 297.696, dec: 8.868 }, { id: 'aldebaran', name: 'Aldebaran', ra: 68.98, dec: 16.509 }, { id: 'antares', name: 'Antares', ra: 247.352, dec: -26.432 },
  { id: 'spica', name: 'Spica', ra: 201.298, dec: -11.161 }, { id: 'pollux', name: 'Pollux', ra: 116.329, dec: 28.026 }, { id: 'fomalhaut', name: 'Fomalhaut', ra: 344.413, dec: -29.622 },
  { id: 'deneb', name: 'Deneb', ra: 310.358, dec: 45.28 }, { id: 'achernar', name: 'Achernar', ra: 24.429, dec: -57.237 }, { id: 'regulus', name: 'Regulus', ra: 152.093, dec: 11.967 },
  GUIDES.arcturus,
];
export const toward = (g: Guide): Vec3 => raDecToWorld(g.ra, g.dec);
export const where = (g: Guide, lat: number, lon: number, ms: number) => altAz(localFrame(spin('earth', ms), 6371, lat, lon), toward(g));

const SIDEREAL = 86164.0905e3;
/** The time nearest to `ms` when a direction crosses the north-south line, on its high pass. */
export function crossing(d: Vec3, lon: number, ms: number): number {
  const s = spin('earth', ms), over = Math.atan2(dot(d, cross(s.pole, s.prime)), dot(d, s.prime)) / DEG;
  return ms + (((over - lon + 540) % 360) - 180) / 360 * SIDEREAL;
}

// ---- Tahiti to Hawaii: north, staying upwind of the islands, then west along their latitude ----
export const DAY_KM = 222; // 120 nautical miles, the navigators' usual sailing day
export const TURN = { lat: 20.5, lon: -149.5 };
const START = { lat: -17.5, lon: -149.5 }, END = { lat: 20.5, lon: -156 };
const NORTH_KM = (TURN.lat - START.lat) * 111.2, WEST_KM = (TURN.lon - END.lon) * 111.2 * Math.cos(TURN.lat * DEG);
export const VOYAGE_DAYS = (NORTH_KM + WEST_KM) / DAY_KM;
export function canoe(day: number): { lat: number; lon: number; west: boolean } {
  const km = Math.max(0, Math.min(VOYAGE_DAYS, day)) * DAY_KM;
  return km < NORTH_KM ? { lat: START.lat + km / 111.2, lon: START.lon, west: false } : { lat: TURN.lat, lon: TURN.lon - (km - NORTH_KM) / (111.2 * Math.cos(TURN.lat * DEG)), west: true };
}
export const ISLANDS = [
  { name: 'Tahiti', lat: -17.65, lon: -149.4 }, { name: '', lat: -16.5, lon: -151.7 }, { name: '', lat: -15.1, lon: -147.7 }, { name: 'Marquesas', lat: -9.4, lon: -140.1 },
  { name: 'Hawaiʻi', lat: 19.6, lon: -155.5 }, { name: '', lat: 20.8, lon: -156.3 }, { name: '', lat: 21.45, lon: -158 }, { name: '', lat: 22.05, lon: -159.5 },
] as const;

/** Declination, in the sky of that year, of a star with this yearly motion (milliarcseconds). */
export function decIn(year: number, g: Guide, pmRa: number, pmDec: number): number {
  const t = MakeTime(new Date(Date.UTC(year, 0, 1))), y = year - 2000;
  const dec = (g.dec + (pmDec * y) / 3.6e6) * DEG, ra = (g.ra + (pmRa * y) / 3.6e6 / Math.cos(g.dec * DEG)) * DEG;
  const v = RotateVector(Rotation_EQJ_EQD(t), new Vector(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec), t));
  return Math.asin(v.z) / DEG;
}
export const arcturusIn = (year: number): number => decIn(year, GUIDES.arcturus, -1093.4, -1999.4);

// ---- the star compass ----
export const HOUSES = ['Lā', 'ʻĀina', 'Noio', 'Manu', 'Nālani', 'Nā Leo', 'Haka'] as const;
const WINDS = ['Koʻolau', 'Malanai', 'Kona', 'Hoʻolua'] as const;
/** 32 houses round the horizon, each centred on its bearing. */
export function house(az: number): { i: number; name: string; quarter: string; az: number } {
  const i = Math.round((((az % 360) + 360) % 360) / 11.25) % 32, q = Math.floor(i / 8), k = i % 8;
  const name = k === 0 ? ['ʻĀkau', 'Hikina', 'Hema', 'Komohana'][q]! : HOUSES[(q === 0 || q === 2 ? 8 - k : k) - 1]!;
  return { i, name, quarter: k === 0 ? '' : WINDS[q]!, az: i * 11.25 };
}
/** Where a star comes up, degrees from north; null if it never crosses the horizon. */
export function risesAt(dec: number, lat: number): number | null {
  const c = Math.sin(dec * DEG) / Math.cos(lat * DEG);
  return Math.abs(c) >= 1 ? null : Math.acos(c) / DEG;
}
