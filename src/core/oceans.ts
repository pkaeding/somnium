/** Europa and Enceladus, from the surface down, and Cassini's dive through a plume. Pure: no drawing. */
export interface IceMoon {
  id: 'europa' | 'enceladus'; name: string; radiusKm: number; /** Surface gravity, m/s2. */ g: number;
  /** Average ice, km, and where the dive is made. */ ice: number; iceHere: number; /** Bottom of the sea, km down. */ floor: number;
  /** Radius of an iron heart, km; 0 for none. */ iron: number;
}
/** Ice on Europa: Juno, 2022 pass. Its sea and Enceladus's: middle of the published models. */
export const MOONS: Readonly<Record<IceMoon['id'], IceMoon>> = {
  europa: { id: 'europa', name: 'Europa', radiusKm: 1560.8, g: 1.315, ice: 29, iceHere: 29, floor: 120, iron: 500 },
  enceladus: { id: 'enceladus', name: 'Enceladus', radiusKm: 252.1, g: 0.113, ice: 20, iceHere: 5, floor: 68, iron: 0 },
};
export type Where = 'surface' | 'ice' | 'sea' | 'floor';
export const whereAt = (m: IceMoon, km: number): Where => (km <= 0 ? 'surface' : km < m.iceHere ? 'ice' : km < m.floor ? 'sea' : 'floor');
/** Weight of what is above, bar. Gravity is taken as even, which is near enough this close to the surface. */
export const pressure = (m: IceMoon, km: number): number => (m.g * (920 * Math.min(km, m.iceHere) + 1020 * Math.max(0, km - m.iceHere)) * 1000) / 1e5;
/** Depth in Earth's sea with the same weight above, metres. */
export const likeOnEarth = (bar: number): number => (bar * 1e5) / (1030 * 9.81);
/** Bottom of the Mariana Trench, metres. */
export const DEEPEST = 10935;
const ball = (r: number) => (4 / 3) * Math.PI * r ** 3;
/** Water in the sea, km3. Uses the average ice. */
export const seaVolume = (m: IceMoon): number => ball(m.radiusKm - m.ice) - ball(m.radiusKm - m.floor);
export const EARTH_SEA = 1.335e9;

/** Cassini's closest dive, 28 October 2015: 49 km up at 8.5 km/s. */
export const PASS = { low: 49, speed: 8.5 };
/** Seconds from closest, to km along the path and km above the ground. Straight, since so small a moon hardly bends it. */
export function pass(s: number): { along: number; height: number } {
  const along = s * PASS.speed, r = MOONS.enceladus.radiusKm;
  return { along, height: Math.hypot(along, r + PASS.low) - r };
}
/** The four cracks near the south pole: about 130 km long and 35 km apart. */
export const CRACKS = [-52, -17.5, 17.5, 52] as const;
export const CRACK_LONG = 130;
/** Seconds the craft spends over the cracked country, either side of closest. */
export const OVER_CRACKS = 70 / PASS.speed;
/** What was found in the spray and in the ring it feeds. */
export const FOUND = [
  { name: 'Water', why: 'Nearly all of it, as vapour and grains of ice' },
  { name: 'Salt', why: 'Table salt, in the bigger grains. The spray comes from a sea that touches rock' },
  { name: 'Hydrogen', why: 'About 1%. Probably made where hot water meets rock. On Earth, microbes live on it' },
  { name: 'Carbon', why: 'Carbon dioxide, methane, and larger molecules built on carbon' },
  { name: 'Silica', why: 'Tiny grains that form in water hotter than about 90 °C' },
  { name: 'Phosphorus', why: 'As phosphate, found in 2023 in grains from the ring that the spray feeds. All life we know needs it' },
] as const;
/** How thick the spray is around the craft, 0 to 1: a sketch, with one bump for each crack. */
export function spray(s: number): number {
  const { along, height } = pass(s);
  return (CRACKS.reduce((t, c) => t + Math.exp(-(((along - c) / (8 + 0.12 * height)) ** 2)), 0) * Math.exp(-(height - PASS.low) / 90)) / 1.1;
}
