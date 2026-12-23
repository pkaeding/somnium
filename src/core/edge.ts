/** The air from the ground to the Space Station, and how fast you must go to stay up there. Pure: no drawing. */
export const EARTH_KM = 6371;
const GE = 398600.44;
/** The standard atmosphere of 1976. Up to 86 km: base height, pressure (Pa), temperature (K), change per km. */
const LOW: readonly (readonly [number, number, number, number])[] = [[0, 101325, 288.15, -6.5], [11, 22632.1, 216.65, 0], [20, 5474.89, 216.65, 1], [32, 868.019, 228.65, 2.8], [47, 110.906, 270.65, 0], [51, 66.9389, 270.65, -2.8], [71, 3.95642, 214.65, -2]];
/** Above: height, pressure, temperature. */
const HIGH: readonly (readonly [number, number, number])[] = [[86, 0.37338, 186.87], [100, 0.032011, 195.08], [120, 2.5382e-3, 360], [150, 4.5422e-4, 634.39], [200, 8.4736e-5, 854.56], [300, 8.7704e-6, 976.01], [400, 1.4518e-6, 995.83], [500, 3.0236e-7, 999.24]];
export function air(km: number): { pressure: number; kelvin: number } {
  if (km < 86) {
    const h = (km * 6356.766) / (6356.766 + km), [b, p, t, l] = LOW.reduce((a, q) => (q[0] <= h ? q : a), LOW[0]!), k = t + l * (h - b);
    return { kelvin: k, pressure: l ? p * (t / k) ** (34.1632 / l) : p * Math.exp((-34.1632 * (h - b)) / t) };
  }
  const i = Math.min(HIGH.length - 2, HIGH.filter((q) => q[0] <= km).length - 1), [a, b] = [HIGH[i]!, HIGH[i + 1]!], u = Math.min(1, (km - a[0]) / (b[0] - a[0]));
  return { pressure: a[1] ** (1 - u) * b[1] ** u, kelvin: a[2] + (b[2] - a[2]) * u };
}
/** Share of all the air that lies above. */
export const above = (km: number): number => air(km).pressure / 101325;
/** How far off the horizon is, km along the ground, and how far it has sunk below level, degrees. */
export const horizon = (km: number): { away: number; dip: number } => { const a = Math.acos(EARTH_KM / (EARTH_KM + km)); return { away: a * EARTH_KM, dip: (a * 180) / Math.PI }; };
export interface Stop { km: number; name: string; text: string; /** Which side of the picture its label goes. */ side: -1 | 1 }
export const STOPS: readonly Stop[] = [
  { km: 8.85, name: 'Everest', side: -1, text: 'The top of Everest. Two-thirds of the air is below you. Most climbers need bottled oxygen' },
  { km: 11, name: 'Airliners', side: 1, text: 'Where airliners fly. It is about 55 °C below zero outside, and nearly all the weather is below' },
  { km: 19, name: 'Water boils at body heat', side: -1, text: 'So little air that water boils at the warmth of your body. Without a pressure suit you would pass out in seconds' },
  { km: 25, name: 'Ozone layer', side: 1, text: 'The ozone here soaks up the sunlight that burns skin. The sky overhead is already nearly black' },
  { km: 41.4, name: 'Highest jump', side: -1, text: 'Alan Eustace jumped from a balloon here in 2014, in a space suit, and fell for more than four minutes' },
  { km: 53.7, name: 'Highest balloon', side: 1, text: 'The highest any balloon has been. Above this there is too little air to hold one up' },
  { km: 82, name: 'Highest clouds', side: -1, text: 'Thin clouds of ice, seen glowing on summer nights in the far north and south. Around here most shooting stars burn out' },
  { km: 100, name: 'The usual line: 100 km', side: 1, text: 'The usual line. It is a round number near the height where a plane would have to go as fast as a satellite just to stay up' },
  { km: 167.4, name: 'Lowest satellite', side: -1, text: 'Japan’s Tsubame held an orbit here for a week in 2019, with its engine running all the time against the faint drag' },
  { km: 250, name: 'Red northern lights', side: 1, text: 'Northern lights start at about 100 km, green, and reach up here, red' },
  { km: 415, name: 'Space Station', side: -1, text: 'The Space Station. There is still a trace of air. It drags the station down by some two kilometres a month, and it has to be pushed back up' },
];
/** What the place is like, for a height that need not be a stop. */
export const nearestStop = (km: number): Stop | null => { const s = [...STOPS].sort((a, b) => Math.abs(a.km - km) - Math.abs(b.km - km))[0]!; return Math.abs(s.km - km) < 0.5 + s.km * 0.07 ? s : null; };
export const lines = (km: number): string => (km < 80 ? 'No, by anyone’s rule' : km < 100 ? 'In the United States, yes. Its line is at 80 km. Most others say not yet' : 'Yes');

export interface Throw { path: [number, number][]; ends: 'lands' | 'orbits' | 'leaves' | 'dips'; /** Km along the ground where it lands. */ along: number; low: number; high: number; /** Minutes to land, or for a lap. */ minutes: number }
/** Something thrown level at a height, with no air in its way. Speeds in km/s, path in Earth radii. */
export function thrown(kms: number, from = 200): Throw {
  const r0 = EARTH_KM + from, E = kms ** 2 / 2 - GE / r0, path: [number, number][] = [];
  let [x, y, vx, vy, t] = [0, r0, kms, 0, 0], low = r0, high = r0, turned = 0, last = Math.PI / 2;
  for (let i = 0; i < 60000; i++) {
    const r = Math.hypot(x, y); if (i % 4 === 0 || r < EARTH_KM) path.push([x / EARTH_KM, y / EARTH_KM]);
    low = Math.min(low, r); high = Math.max(high, r);
    if (r < EARTH_KM) return { path, ends: 'lands', along: turned * EARTH_KM, low: 0, high: high - EARTH_KM, minutes: t / 60 };
    if (turned >= 2 * Math.PI) return { path, ends: low - EARTH_KM < 100 ? 'dips' : 'orbits', along: 0, low: low - EARTH_KM, high: high - EARTH_KM, minutes: t / 60 };
    if (E >= 0 && r > 12 * EARTH_KM) break;
    const dt = Math.min(400, 0.004 * Math.sqrt(r ** 3 / GE)), a = -GE / r ** 3; vx += (a * x * dt) / 2; vy += (a * y * dt) / 2; x += vx * dt; y += vy * dt; const q = -GE / Math.hypot(x, y) ** 3; vx += (q * x * dt) / 2; vy += (q * y * dt) / 2; t += dt;
    const now = Math.atan2(y, x); let d = last - now; if (d < -Math.PI) d += 2 * Math.PI; turned += d; last = now;
  }
  return { path, ends: 'leaves', along: 0, low: low - EARTH_KM, high: Infinity, minutes: t / 60 };
}
export const circular = (km: number): number => Math.sqrt(GE / (EARTH_KM + km));
export const escape = (km: number): number => circular(km) * Math.SQRT2;
