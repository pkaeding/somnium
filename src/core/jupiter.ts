/** Winds on Jupiter, simplified. Pure: no drawing. Degrees, metres a second (east is more than nothing), km. */
export const RADIUS = 71492, SPOT = { lat: -22, days: 4.5 };
/** Rounded from the pattern spacecraft measured: strong streams, east and west by turns. */
const JETS: readonly [number, number][] = [[-70, 0], [-58, 25], [-50, 0], [-43, 35], [-38, 0], [-33, 40], [-27, 30], [-20, -55], [-14, 10], [-7, 130], [0, 85], [7, 105], [13, 0], [17, -25], [20, 60], [23.5, 150], [28, 10], [31, -30], [36, 25], [42, 15], [48, 30], [58, 20], [70, 0]];
export function wind(lat: number): number { for (let i = 1; i < JETS.length; i++) { const [a, u] = JETS[i - 1]!, [b, v] = JETS[i]!; if (lat <= b) return lat < a ? 0 : u + ((v - u) * (1 - Math.cos((Math.PI * (lat - a)) / (b - a)))) / 2; } return 0; }
/** Width of the Great Red Spot, km: near 40,000 around 1890, half that in 2004, 16,350 in 2017. */
export const width = (year: number): number => (year <= 2004 ? 40000 - ((year - 1890) / 114) * 20000 : Math.max(12000, 20000 - ((year - 2004) / 13) * 3650));
/** Move a speck for this many hours, in the frame that turns with the spot. Longitudes from the spot's middle. */
export function blow(lat: number, lon: number, hours: number, year: number): [number, number] {
  const k = Math.cos((lat * Math.PI) / 180), KM = (Math.PI * RADIUS) / 180, a = width(year) / 2 / KM, b = 6, x = lon * k, y = lat - SPOT.lat, r = Math.hypot(x / a, y / b), t = hours * 3600;
  if (r < 1.25) { // Round the spot against the clock, once in a few days. In the south that is backwards for a storm: it is a high.
    const w = ((2 * Math.PI) / (SPOT.days * 24)) * hours, u = Math.atan2(y / b, x / a) + w; return [SPOT.lat + b * r * Math.sin(u), (a * r * Math.cos(u)) / k]; }
  const u = wind(lat); return [lat, lon + (u * t) / 1000 / (KM * k)];
}
