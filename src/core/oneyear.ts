/** All of time squeezed into one year. Pure: no drawing. */
export const AGE = 13.787e9;
export const SPANS = [{ id: 'year', label: 'The whole year', years: AGE }, { id: 'december', label: 'December', years: (AGE * 31) / 365 }, { id: 'day', label: 'The last day', years: AGE / 365 }, { id: 'minute', label: 'The last minute', years: AGE / 365 / 1440 }] as const;
export type Span = (typeof SPANS)[number];
/** Name, and how many years ago. */
export const EVENTS: readonly [string, number][] = [
  ['The Big Bang', AGE], ['The oldest galaxies we have seen', 13.5e9], ['The Milky Way’s disc forms', 8.8e9], ['The Sun and Earth', 4.57e9], ['First signs of life', 3.7e9], ['Oxygen in the air', 2.4e9], ['Cells with a nucleus', 1.7e9],
  ['Animals of every kind', 5.38e8], ['Plants on land', 4.7e8], ['First dinosaurs', 2.33e8], ['First flowers', 1.35e8], ['The dinosaurs die', 6.6e7],
  ['Our line and the chimpanzees’ part', 6.5e6], ['First stone tools', 3.3e6], ['Fire', 1e6], ['Our own species', 3e5],
  ['The last ice age is coldest', 20000], ['Farming', 11500], ['Writing', 5200], ['The pyramids', 4550], ['Eratosthenes measures the Earth', 2266], ['Galileo’s telescope', 417], ['The first Moon landing', 57],
];
/** Seconds of the squeezed year left before midnight on 31 December. */
export const toGo = (ago: number): number => (ago / AGE) * 365 * 86400;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** The date and time in the squeezed year. */
export function stamp(ago: number): string {
  const left = toGo(ago); if (left < 0.0005) return 'midnight, 31 December'; if (left < 60) return `${left < 10 ? left.toFixed(left < 1 ? 2 : 1) : Math.round(left)} seconds to midnight`;
  const at = Math.min(365 * 86400 - 1, Math.max(0, 365 * 86400 - left)); let d = Math.floor(at / 86400), m = 0; while (d >= DAYS[m]!) d -= DAYS[m++]!;
  const s = at % 86400; return `${d + 1} ${MONTHS[m]}${left < 40 * 86400 ? `, ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : ''}`;
}
export const inSpan = (s: Span): [string, number][] => EVENTS.filter(([, a]) => a <= s.years * 1.0001).map(([n, a]) => [n, a]);
