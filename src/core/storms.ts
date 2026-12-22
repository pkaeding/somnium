/** Clouds thrown off by the Sun, on their way here. Pure: no drawing. */
import { KM_PER_AU } from './units';

export interface Storm { id: string; name: string; /** Hours from the Sun to Earth. */ hours: number; /** Peak activity level, 0 to 9. */ kp: number; /** A moment at its height, or null for tonight. */ when: number | null; did: string }
export const STORMS: readonly Storm[] = [
  { id: 'usual', name: 'An ordinary one', hours: 80, kp: 5, when: null, did: 'Northern lights a little farther from the poles than usual. Power companies and satellite operators take note, and nobody else does. There are dozens of days like this in a busy year' },
  { id: 'may2024', name: 'May 2024', hours: 60, kp: 9, when: Date.UTC(2024, 4, 11, 2), did: 'Lights seen from Mexico, Spain and Italy. Satellites sank lower as the upper air swelled. Satellite guidance went wrong on many American farms in planting season. No great harm: warnings went out, and power grids were ready' },
  { id: 'carrington', name: 'September 1859', hours: 17.5, kp: 9, when: Date.UTC(1859, 8, 2, 7), did: 'The greatest on record. Lights were seen near the tropics, bright enough in places to read by. Telegraph wires sparked, and some worked with their batteries unplugged. Today it could black out whole regions, perhaps for a long time, and damage many satellites' },
];
export const STORM = (id: string): Storm => STORMS.find((s) => s.id === id) ?? STORMS[0]!;
/** Average speed on the way, km a second. */
export const speedOf = (s: Storm): number => KM_PER_AU / (s.hours * 3600);
/** Minutes of sure warning: from the watching spacecraft, 1.5 million km out, to us. */
export const warning = (s: Storm): number => 1.5e6 / speedOf(s) / 60;
/** Distance of the cloud's front edge from the Sun, AU, some hours after it left. */
export const front = (s: Storm, hours: number): number => Math.max(0, hours / s.hours);
