/** Going to the stars. Pure: no drawing. Years, light-years, and speed as a share of light's. */
export const LIGHT = 299792.458;
/** One Earth gravity, light-years per year per year. */
export const G = (9.80665 * 31557600) / 299792458;
/** A trip that speeds up half the way and slows down the other half. */
export function trip(ly: number, push: number): { ship: number; earth: number; top: number; short: number; fuel: number } {
  const a = push * G, half = Math.acosh(1 + (a * ly) / 2), top = Math.tanh(half);
  // `short` keeps its digits where 1 - top would not.
  return { ship: (2 * half) / a, earth: (2 * Math.sinh(half)) / a, top, short: 2 / (Math.exp(2 * half) + 1), fuel: Math.exp(2 * half) };
}
/** Share of the way, years on Earth and speed, at this share of the ship's time. */
export function along(ly: number, push: number, u: number): { way: number; earth: number; ship: number; speed: number } {
  const a = push * G, T = trip(ly, push), half = T.ship / 2, s = u * T.ship, back = s > half, k = a * (back ? T.ship - s : s), x = (Math.cosh(k) - 1) / a / ly, e = Math.sinh(k) / a;
  return { way: back ? 1 - x : x, earth: back ? T.earth - e : e, ship: s, speed: Math.tanh(k) };
}
export const PLACES = [{ value: 'proxima', label: 'Proxima, the nearest star', ly: 4.2465 }, { value: 'trappist', label: 'TRAPPIST-1, with seven planets', ly: 40.7 }, { value: 'centre', label: 'The middle of the galaxy', ly: 26700 }, { value: 'andromeda', label: 'The Andromeda galaxy', ly: 2.5e6 }] as const;
export const CRAFT = [{ name: 'Voyager 1', kms: 17 }, { name: 'Parker, at its fastest', kms: 191 }, { name: 'A sail pushed by lasers', kms: 0.2 * LIGHT }, { name: 'Light', kms: LIGHT }] as const;
export const yearsTo = (ly: number, kms: number): number => (ly * LIGHT) / kms;
