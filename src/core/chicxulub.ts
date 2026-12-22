/** The impact that ended the age of dinosaurs. Pure: no drawing. */
export const SITE = { /** Where the crater is on today's globe. */ now: { lat: 21.3, lon: -89.5 }, /** and where that spot lay then, in the same plate model as the map. */ then: { lat: 24.95, lon: -62.14 } };
export const ASTEROID = { km: 12, speed: 20, density: 3000 };
export const CRATER_KM = 180;
const HIROSHIMA = 6.3e13;
export const energyJ = ({ km, speed, density } = ASTEROID): number => 0.5 * density * (Math.PI / 6) * (km * 1000) ** 3 * (speed * 1000) ** 2;
export const bombs = (): number => energyJ() / HIROSHIMA;

const MIN = 60, HOUR = 3600, DAY = 86400, YEAR = 365.25 * DAY;
/** Slider position to seconds after the impact. Each stage gets its own share of the slider. */
const STEPS: readonly [number, number][] = [[0, -30], [0.12, 0], [0.3, 10 * MIN], [0.45, HOUR], [0.6, DAY], [0.75, YEAR], [1, 30 * YEAR]];
export function secondsAt(s: number): number {
  const i = Math.max(1, STEPS.findIndex(([x]) => x >= s));
  const [[a, ta], [b, tb]] = [STEPS[i - 1]!, STEPS[i]!];
  const f = Math.max(0, Math.min(1, (s - a) / (b - a)));
  // Even steps at first, then ever longer ones.
  return ta <= 0 ? ta + f * (tb - ta) : ta * (tb / ta) ** f;
}
export function sayTime(sec: number): string {
  if (sec < 0) return `${Math.ceil(-sec)} seconds before`;
  const n = (v: number, unit: string) => { const k = Math.round(v); return `${k} ${unit}${k === 1 ? '' : 's'} after`; };
  return sec < 90 ? n(sec, 'second') : sec < 90 * MIN ? n(sec / MIN, 'minute') : sec < 2 * DAY ? n(sec / HOUR, 'hour') : sec < 60 * DAY ? n(sec / DAY, 'day') : sec < 2 * YEAR ? n(sec / YEAR * 12, 'month') : n(sec / YEAR, 'year');
}
/** How far round the world the falling wreckage has reached, 0 to 180 degrees. Thrown almost to orbit, it needs a few hours. */
export const fallout = (sec: number): number => (sec <= 0 ? 0 : 180 * Math.min(1, (sec / (4 * HOUR)) ** 0.6));
/** Glow of the sky from wreckage falling back, a while after it arrives overhead. */
export const heat = (sec: number): number => (sec <= 0 ? 0 : Math.exp(-sec / (5 * HOUR)));
/** Share of sunlight kept out. Dark for about two years, clear after fifteen or so. */
export function shroud(sec: number): number {
  if (sec <= 0) return 0;
  const y = sec / YEAR;
  return (1 - Math.exp(-sec / (12 * HOUR))) / (1 + (y / 4) ** 2.2);
}
/** Rough change in the world's average temperature, degrees C: a plunge of up to about 15, then a slow return. */
export function chill(sec: number): number {
  const y = Math.max(0, sec / YEAR);
  return -15 * (1 - Math.exp(-y / 0.6)) / (1 + (y / 9) ** 2.4);
}
