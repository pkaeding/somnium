/** Keeping the calendar in step with the seasons. Pure: no drawing. */
export const YEAR = 365.24219;
export type Rule = 'none' | 'julian' | 'gregorian';
export const RULES: Record<Rule, { name: string; year: number }> = { none: { name: 'Never', year: 365 }, julian: { name: 'Every 4 years', year: 365.25 }, gregorian: { name: 'Ours: skip 3 in every 400 years', year: 365.2425 } };
export const leap = (y: number, r: Rule): boolean => r !== 'none' && y % 4 === 0 && (r === 'julian' || y % 100 !== 0 || y % 400 === 0);
/** Leap days in the years from 1 up to and including this one. */
const upTo = (y: number, r: Rule): number => (r === 'none' ? 0 : Math.floor(y / 4) - (r === 'gregorian' ? Math.floor(y / 100) - Math.floor(y / 400) : 0));
/** Days by which spring has slid through the calendar after this many years from the year 2000. Above nothing: spring comes later by the calendar. */
export const slip = (years: number, r: Rule): number => years * YEAR - (years * 365 + upTo(1999 + years, r) - upTo(1999, r));
/** Years to be a whole day out, on average. */
export const dayOut = (r: Rule): number => 1 / Math.abs(YEAR - RULES[r].year);
