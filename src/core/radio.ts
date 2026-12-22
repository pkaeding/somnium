/** How far our radio has got, and whom it has passed. */
import { MESSAGES, WORLDS } from '../data/radio';
import { raDecToWorld } from './frames';
import { AU_PER_LY } from './units';
import { scale, type Vec3 } from './vec';

/** The first regular public television service, from London, began in November 1936. */
export const FIRST = 1936.84;
export const yearOf = (ms: number): number => 1970 + ms / (365.2425 * 86400e3);
/** Light-years out from Earth of something sent in `sent`, by `year`. */
export const reach = (sent: number, year: number): number => Math.max(0, year - sent);

export interface World { name: string; ly: number; sunlight: number; siblings: number; pos: Vec3; heard: number }
export const worlds: readonly World[] = WORLDS.map(([name, ra, dec, ly, sunlight, siblings]) => ({ name, ly, sunlight, siblings, pos: scale(raDecToWorld(ra, dec), ly * AU_PER_LY), heard: FIRST + ly }));
export interface Message { target: string; name: string; ly: number; sent: number; arrives: number; dir: Vec3 }
export const messages: readonly Message[] = MESSAGES.map(([target, ra, dec, ly, sent, name]) => ({ target, name, ly, sent, arrives: sent + ly, dir: raDecToWorld(ra, dec) }));

/** Stars within reach, from the 331,312 objects of the Gaia Catalogue of Nearby Stars, 91% of them truly within 326 light-years. */
export const starsWithin = (ly: number): number => 331312 * 0.91 * (ly / 326.2) ** 3;

/** How far each kind of signal could be picked up with radio telescopes like our own. */
export const LOUDNESS = [
  { id: 'phones', name: 'Phone masts', ly: 4 },
  { id: 'radar', name: 'Airport radar', ly: 200 },
  { id: 'arecibo', name: 'The great Arecibo radar beam', ly: 12000 },
] as const;
