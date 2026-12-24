/** Stars in order of size, side by side. Pure: no drawing. */
export const SUN_KM = 695700, AU_KM = 149597870.7;
export interface Big { name: string; /** Half-width, in Suns. */ suns: number; kelvin: number; note: string }
export const BIGS: readonly Big[] = [
  { name: 'The Earth', suns: 6371 / SUN_KM, kelvin: 0, note: 'Our own world, to start from' },
  { name: 'Proxima Centauri', suns: 0.154, kelvin: 3000, note: 'A red dwarf, the nearest star after the Sun. Most stars are about like this' },
  { name: 'The Sun', suns: 1, kelvin: 5772, note: 'Bigger than nine stars in ten' },
  { name: 'Sirius', suns: 1.71, kelvin: 9900, note: 'The brightest star in our night sky' },
  { name: 'Pollux', suns: 9.1, kelvin: 4590, note: 'An orange giant in Gemini, with a planet of its own' },
  { name: 'Aldebaran', suns: 45, kelvin: 3900, note: 'The red eye of Taurus, the bull. The Sun will swell even larger than this one day' },
  { name: 'Rigel', suns: 75, kelvin: 12100, note: 'A blue supergiant, one foot of Orion' },
  { name: 'Betelgeuse', suns: 760, kelvin: 3600, note: 'A red supergiant, one shoulder of Orion. You can see it on any clear winter night' },
  { name: 'UY Scuti', suns: 909, kelvin: 3550, note: 'Often called the biggest of all, from an older measurement that made it almost twice this size' },
  { name: 'Stephenson 2 DFK 1', suns: 1840, kelvin: 3200, note: 'Perhaps the biggest known. But its distance is so unsure that its size may be far off' },
];
/** Middles, in Suns, when they stand in a row, each just clear of the last. */
export const ROW: readonly number[] = BIGS.reduce<number[]>((a, b, i) => [...a, i ? a[i - 1]! + BIGS[i - 1]!.suns + b.suns * 1.12 : 0], []);
/** The place in the row to look at, and the half-width that fills the view, for a step anywhere between two stars. */
export function look(step: number): { at: number; suns: number } {
  const i = Math.min(BIGS.length - 2, Math.max(0, Math.floor(step))), t = Math.min(1, step - i), a = BIGS[i]!.suns, q = BIGS[i + 1]!.suns / a;
  return { suns: a * q ** t, at: ROW[i]! + ((ROW[i + 1]! - ROW[i]!) * (q ** t - 1)) / (q - 1) };
}
const ORBITS: readonly [string, number][] = [['Mercury', 0.387], ['Venus', 0.723], ['the Earth', 1], ['Mars', 1.524], ['Jupiter', 5.203], ['Saturn', 9.54]];
/** The farthest planet that a star would swallow if it stood in for the Sun. */
export const swallows = (suns: number): string | null => ORBITS.filter(([, au]) => au < (suns * SUN_KM) / AU_KM).pop()?.[0] ?? null;
/** Days for an airliner, at 900 km an hour, to fly once round. */
export const flight = (suns: number): number => (2 * Math.PI * suns * SUN_KM) / 900 / 24;
