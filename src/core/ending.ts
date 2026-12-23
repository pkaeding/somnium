/** The far future, as far as today's physics can say. Times are years from now, as powers of ten. */
export interface Chapter { log: number; name: string; text: string }
/** Evenly spaced along the slider, though each step is far longer than all before it. */
export const CHAPTERS: readonly Chapter[] = [
  { log: 8, name: 'Much like today', text: 'New stars still form from gas, as old ones die.' },
  { log: 9.7, name: 'The Sun swells', text: 'The Sun runs out of fuel in its middle and becomes a giant. Our galaxy and Andromeda may merge at around this time.' },
  { log: 11.2, name: 'Alone', text: 'Space has stretched so much that no light from other groups of galaxies can reach us. Anyone born now would think our galaxy was the whole universe.' },
  { log: 12.5, name: 'Only small stars left', text: 'Gas for new stars is running low. Bright blue stars are long gone. The red dwarfs, which sip their fuel, shine on.' },
  { log: 13.1, name: 'The last stars go out', text: 'The smallest red dwarfs burn the last of their fuel. The age of starlight is over. It lasted thousands of times longer than the universe has so far.' },
  { log: 14.2, name: 'Embers', text: 'What is left are dead stars, cooling in the dark: white dwarfs, neutron stars and black holes. Once in a long while two failed stars collide and one small new star lights up.' },
  { log: 20, name: 'The galaxy comes apart', text: 'Near misses between dead stars have flung most of them out into empty space. The rest have fallen in toward the great black hole.' },
  { log: 37, name: 'Matter itself may decay', text: 'If protons fall apart, as some theories say, every dead star and planet has evaporated by about now. Nobody has ever seen a proton decay.' },
  { log: 67, name: 'Black holes begin to go', text: 'Black holes are all that is left. They leak a faint glow and very slowly shrink, a process Stephen Hawking worked out. The smallest go first, each with a last flash.' },
  { log: 100, name: 'The last black hole', text: 'The very largest has shrunk away. Nothing now happens that we have a name for.' },
  { log: 106, name: 'The dark', text: 'A thin mist of light and tiny particles, spread ever wider, a hair above the coldest cold.' },
];
/** Slider position, 0 to 1, to power of ten and back. */
export function logAt(s: number): number {
  const x = Math.max(0, Math.min(1, s)) * (CHAPTERS.length - 1), i = Math.min(CHAPTERS.length - 2, Math.floor(x));
  return CHAPTERS[i]!.log + (CHAPTERS[i + 1]!.log - CHAPTERS[i]!.log) * (x - i);
}
export function placeOf(log: number): number {
  const i = Math.max(0, Math.min(CHAPTERS.length - 2, CHAPTERS.filter((c) => c.log <= log).length - 1));
  return Math.max(0, Math.min(1, (i + (log - CHAPTERS[i]!.log) / (CHAPTERS[i + 1]!.log - CHAPTERS[i]!.log)) / (CHAPTERS.length - 1)));
}
/** The chapter that has begun. */
export const chapterAt = (s: number): Chapter => CHAPTERS[Math.floor(1e-6 + Math.max(0, Math.min(1, s)) * (CHAPTERS.length - 1))]!;

/** Years a star shines, as a power of ten, from its mass in Suns. A tenth of a Sun lasts about ten trillion years. */
export const lifeLog = (mass: number): number => 10 - 3 * Math.log10(mass);
/** Years for a black hole to evaporate, as a power of ten, from its mass in Suns. */
export const holeLog = (mass: number): number => Math.log10(2.1e67) + 3 * Math.log10(mass);
export const SGR_A = 4.3e6;

export interface Cast {
  count: number;
  /** Place in the galaxy, in galaxy radii; y is up. */
  pos: Float32Array;
  /** Power of ten when it lights and when it goes out; 0 to 1 for colour, red to blue. */
  look: Float32Array;
  /** How it leaves when the galaxy comes apart: outward speed, or below zero to fall in. */
  leave: Float32Array;
}
const roller = (seed: number) => { let s = seed; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Stars of a made-up galaxy, with how long each lasts. */
export function cast(n: number): Cast {
  const roll = roller(11), pos = new Float32Array(n * 3), look = new Float32Array(n * 3), leave = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const bulge = roll() < 0.22, r = bulge ? 0.2 * Math.sqrt(-Math.log(1 - roll() * 0.98)) : Math.min(1.25, -0.3 * Math.log(1 - roll() * 0.985));
    const a = (bulge ? 0 : Math.log(r / 0.08) * 2.6 + (roll() < 0.5 ? 0 : Math.PI) + (roll() + roll() - 1) * 1.3) + (bulge ? roll() * 2 * Math.PI : 0);
    pos.set([r * Math.cos(a), (roll() + roll() - 1) * (bulge ? 0.13 * Math.exp(-r * 4) + 0.03 : 0.025), r * Math.sin(a)], i * 3);
    // Small stars far outnumber big ones, but the big ones are the ones you see, so show a fair mix of both.
    const mass = 0.08 * (60 / 0.08) ** (roll() ** 2.2);
    // Half are shining already. The rest form later, fewer and fewer as the gas runs out.
    const born = roll() < 0.5 && mass < 2 ? 0 : -Math.log(1 - roll() * 0.999) * 8e9 * (mass < 0.5 ? 20 : 1);
    look.set([born < 1e8 ? 0 : Math.log10(born), Math.log10(born + 10 ** lifeLog(mass)), Math.max(0, Math.min(1, Math.log10(mass / 0.08) / Math.log10(3 / 0.08)))], i * 3);
    leave[i] = roll() < 0.9 ? 0.4 + roll() : -1;
  }
  return { count: n, pos, look, leave };
}
export const shining = (c: Cast, log: number): number => { let k = 0; for (let i = 0; i < c.count; i++) if (c.look[i * 3]! <= log && c.look[i * 3 + 1]! > log) k++; return k; };

export interface Hole { pos: readonly [number, number, number]; mass: number; gone: number }
/** A few black holes, from star-sized to the largest known. */
export const HOLES: readonly Hole[] = (() => {
  const roll = roller(4), out: Hole[] = [{ pos: [0, 0, 0], mass: SGR_A, gone: holeLog(SGR_A) }];
  for (let i = 0; i < 46; i++) { const m = i < 34 ? 5 + 40 * roll() : 10 ** (5.5 + 5.6 * ((i - 34) / 11)), a = roll() * 6.28, r = 0.15 + 0.95 * Math.sqrt(roll()); out.push({ pos: [r * Math.cos(a), (roll() - 0.5) * 0.3, r * Math.sin(a)], mass: m, gone: holeLog(m) }); }
  return out;
})();
export const holesLeft = (log: number): number => HOLES.filter((h) => h.gone > log).length;
