/** The Sun as a grapefruit, and everything else to the same scale. Pure: no drawing. */
import { BODY } from '../data/bodies';
import type { Place } from '../data/places';
import { DEG, KM_PER_AU } from './units';

/** Width of the grapefruit, metres. */
export const FRUIT_M = 0.12;
/** Real kilometres to one metre of the model. */
export const KM_PER_M = (2 * BODY.sun.radiusKm) / FRUIT_M;
export const LIGHT_KMS = 299792.458;
export const LY_KM = LIGHT_KMS * 86400 * 365.25;
/** One light-year in the model, in kilometres you could travel. */
export const LY_MODEL_KM = LY_KM / KM_PER_M / 1000;
export const modelM = (km: number): number => km / KM_PER_M;
/** Speed of light in the model, metres a second. */
export const LIGHT_MODEL = LIGHT_KMS / KM_PER_M;
export const EARTH_R = BODY.earth.radiusKm;
/** The farthest you can get from anywhere, along the ground. */
export const FAR_SIDE_KM = Math.PI * EARTH_R;

export interface Stop { id: string; name: string; /** Metres from the grapefruit, and across. */ at: number; wide: number; like: string }
const stop = (id: 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto', au: number, like: string): Stop =>
  ({ id, name: BODY[id].name, at: modelM(au * KM_PER_AU), wide: modelM(2 * BODY[id].radiusKm), like });
/** Average distances from the Sun, AU. */
export const STOPS: readonly Stop[] = [
  { id: 'sun', name: 'The Sun', at: 0, wide: FRUIT_M, like: 'a grapefruit' },
  stop('mercury', 0.387, 'a grain of sand'), stop('venus', 0.723, 'a poppy seed'), stop('earth', 1, 'a poppy seed'), stop('mars', 1.524, 'a grain of sand'),
  stop('jupiter', 5.203, 'a blueberry'), stop('saturn', 9.537, 'a pea'), stop('uranus', 19.19, 'a peppercorn'), stop('neptune', 30.07, 'a peppercorn'), stop('pluto', 39.48, 'a speck of dust'),
];
/** Length with a unit that suits it. */
export function long(m: number): string {
  if (m < 0.01) return `${(m * 1000).toFixed(1)} mm`;
  if (m < 1) return `${(m * 100).toFixed(m < 0.1 ? 1 : 0)} cm`;
  if (m < 1000) return `${m.toFixed(m < 20 ? 1 : 0)} m`;
  return m < 1e5 ? `${(m / 1000).toFixed(1)} km` : `${(Math.round(m / 1e4) * 10).toLocaleString('en-US')} km`;
}

export interface Neighbour { id: string; name: string; ly: number; /** Right ascension, degrees, used as the way to walk. */ ra: number }
/** Measured distances, light-years. */
export const NEIGHBOURS: readonly Neighbour[] = [
  { id: 'proxima', name: 'Proxima Centauri', ly: 4.246, ra: 217.4 }, { id: 'barnard', name: 'Barnard’s Star', ly: 5.963, ra: 269.5 },
  { id: 'sirius', name: 'Sirius', ly: 8.6, ra: 101.3 }, { id: 'epseri', name: 'Epsilon Eridani', ly: 10.47, ra: 53.2 }, { id: 'procyon', name: 'Procyon', ly: 11.46, ra: 114.8 },
  { id: 'tauceti', name: 'Tau Ceti', ly: 11.91, ra: 26 }, { id: 'altair', name: 'Altair', ly: 16.73, ra: 297.7 }, { id: 'vega', name: 'Vega', ly: 25.04, ra: 279.2 },
];
export interface Spot { lat: number; lon: number }
/** Where you end up after going `km` over the ground, setting off at `bearing` degrees from north. */
export function travel(from: Spot, bearing: number, km: number): Spot {
  const d = km / EARTH_R, la = from.lat * DEG, b = bearing * DEG;
  const lat = Math.asin(Math.max(-1, Math.min(1, Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b))));
  const lon = from.lon * DEG + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(lat));
  return { lat: lat / DEG, lon: ((((lon / DEG + 180) % 360) + 360) % 360) - 180 };
}
export function apart(a: Spot, b: Spot): number {
  const s = Math.sin(((b.lat - a.lat) * DEG) / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(((b.lon - a.lon) * DEG) / 2) ** 2;
  return 2 * EARTH_R * Math.asin(Math.min(1, Math.sqrt(s)));
}
/** Does the star still fit on Earth? */
export const fits = (n: Neighbour): boolean => n.ly * LY_MODEL_KM < FAR_SIDE_KM;
/** Other cities, nearest first, with the distance as light-years of the model. */
export const cityYears = (from: Place, all: readonly Place[]): { place: Place; ly: number }[] =>
  all.filter((c) => c !== from && !/Pole/.test(c.name)).map((place) => ({ place, ly: apart(from, place) / LY_MODEL_KM })).sort((a, b) => a.ly - b.ly);
