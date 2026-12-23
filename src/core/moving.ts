/** How fast you are moving, against one thing after another. Pure: no drawing. Km a second. */
import { lbToWorld, raDecToWorld } from './frames';
import type { Vec3 } from './vec';

export const spinSpeed = (lat: number): number => (2 * Math.PI * 6378.1 * Math.cos((lat * Math.PI) / 180)) / 86164.1;
export const ORBIT = 29.78;
/** Round the galaxy. Good to about 5%. */
export const GALAXY = 230;
export const LIGHT = 299792.458;
/** Against the oldest light. */
export const REST = 369.82;
/** The way we go round the galaxy, and the way we go against the oldest light. */
export const ONWARD: Vec3 = lbToWorld(90, 0);
export const AHEAD: Vec3 = raDecToWorld(167.94, -6.94);
/** Angle between our way round the galaxy and the flat plane of the planets, degrees. */
export const SLANT = Math.abs(Math.asin(ONWARD[1])) * (180 / Math.PI);
/** Thousandths of a degree by which the sky ahead is warmer than average. */
export const WARMER = (REST / LIGHT) * 2725.5;
/** Astronomical units moved in one year round the galaxy. */
export const PER_YEAR = (GALAXY * 86400 * 365.25) / 149597870.7;
