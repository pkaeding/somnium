/** From the Earth to the edge of what we can see. Pure: no drawing. Half-widths in km. */
import { KM_PER_AU } from './units';
export const LY = 9.4607e12;
export interface Step { name: string; km: number; note: string }
export const STEPS: readonly Step[] = [
  { name: 'The Earth', km: 6371, note: 'Light would go round it seven times in a second' },
  { name: 'The Moon’s path', km: 384400, note: 'The farthest that people have ever been. Light takes 1.3 seconds' },
  { name: 'The Earth’s path', km: KM_PER_AU, note: 'Light takes 8 minutes from the Sun' },
  { name: 'Neptune’s path', km: 30.07 * KM_PER_AU, note: 'The last of the planets. Light takes 4 hours' },
  { name: 'The Oort cloud', km: 1.6 * LY, note: 'A great shell of icy lumps, thought to be the home of far-off comets. Its size is not well known' },
  { name: 'The nearest hundred stars', km: 21 * LY, note: 'Our radio and television shows have already passed all of these' },
  { name: 'The Milky Way', km: 50000 * LY, note: 'Our galaxy: a hundred billion stars or more' },
  { name: 'The Local Group', km: 5e6 * LY, note: 'Our galaxy, Andromeda, and their small companions' },
  { name: 'Laniakea', km: 2.6e8 * LY, note: 'Our home supercluster, of some 100,000 galaxies. The name is Hawaiian for “immense heaven”' },
  { name: 'All that we can see', km: 4.65e10 * LY, note: 'The observable universe. Light from beyond this has not had time to reach us' },
];
export const LOW = Math.log10(STEPS[0]!.km), HIGH = Math.log10(STEPS.at(-1)!.km);
export const nearest = (log: number): Step => STEPS.reduce((a, b) => (Math.abs(Math.log10(b.km) - log) < Math.abs(Math.log10(a.km) - log) ? b : a));
