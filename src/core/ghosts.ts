/** Neutrinos from the Sun. Pure: no drawing. */
/** Through each square centimetre facing the Sun, each second, at Earth. */
export const FLOW = 6.5e10;
export const LY_KM = 9.4607e12;
/** Share stopped by this many km of lead, if a light-year stops half. */
export const stopped = (km: number): number => 1 - 0.5 ** (km / LY_KM);
/** Seconds from the middle of the Sun to us, straight out at the speed of light. */
export const TRIP = 149597870.7 / 299792.458;
/** How many go through something of this many square metres in this many seconds. */
export const through = (m2: number, seconds: number): number => FLOW * 1e4 * m2 * seconds;
