/** The exploded star of July 1054. Pure: no drawing. */
import type { BodyId } from '../data/bodies';
import { raDecToWorld } from './frames';
import { DAY, on, seen } from './meet';
import { dot, type Vec3 } from './vec';
/** 4 July 1054 by the calendar of the time is 10 July by ours. Dawn in Kaifeng, China. */
export const FIRST = on(1054, 7, 10) - DAY / 6;
export const PLACE: Vec3 = raDecToWorld(83.633, 22.014);
export const BY_DAY = 23, GONE = 653, LY = 6500, KM_S = 1500;
/** How bright it looked, as a magnitude: a straight fade between the three things that were written down. */
export const looked = (day: number): number => (day <= BY_DAY ? -6 + (1.8 * day) / BY_DAY : -4.2 + (10.2 * (day - BY_DAY)) / (GONE - BY_DAY));
export const beside = (id: BodyId, day: number): number => (Math.acos(Math.min(1, dot(seen(id, FIRST + day * DAY), PLACE))) * 180) / Math.PI;
/** Light-years from side to side, in the year we see it. */
export const wide = (year: number): number => (2 * Math.max(0, year - 1054.5) * KM_S) / 299792.458;
