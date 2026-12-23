/** The size of the Earth from shadows. Pure: no drawing. */
import { DEG } from './units';

export interface City { id: string; name: string; lat: number }
/** Syene (now Aswan) comes first: there the Sun stood overhead. Where each lies east or west is left out. */
export const CITIES: readonly City[] = [
  { id: 'syene', name: 'Syene', lat: 24.1 }, { id: 'alexandria', name: 'Alexandria', lat: 31.2 }, { id: 'athens', name: 'Athens', lat: 38 }, { id: 'rome', name: 'Rome', lat: 41.9 },
  { id: 'london', name: 'London', lat: 51.5 }, { id: 'stockholm', name: 'Stockholm', lat: 59.3 }, { id: 'tromso', name: 'Tromsø', lat: 69.6 },
];
export const AROUND = 40008;
const HOME = CITIES[0]!, PER_DEGREE = AROUND / 360;
/** Km north of Syene. */
export const away = (c: City): number => (c.lat - HOME.lat) * PER_DEGREE;
/** The Sun's distance from overhead there, degrees, when it is overhead at Syene: what a stick really shows. */
export const real = (c: City): number => c.lat - HOME.lat;
/** On a flat Earth, a near Sun this high would give Alexandria its true shadow. */
export const NEAR_SUN = away(CITIES[1]!) / Math.tan(real(CITIES[1]!) * DEG);
export const flat = (c: City): number => Math.atan(away(c) / NEAR_SUN) / DEG;
/** Shadow of a stick one metre tall, cm. */
export const shadow = (degrees: number): number => 100 * Math.tan(degrees * DEG);
/** All the way round, from two places `km` apart north to south whose sticks lean `degrees` differently to the Sun. */
export const round = (km: number, degrees: number): number => (km * 360) / degrees;
export const lean = (cm: number): number => Math.atan(cm / 100) / DEG;
