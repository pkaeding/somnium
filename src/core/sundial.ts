/** Sundials: where the shadow falls, and why it and the clock disagree. Pure: no drawing. */
import type { Place } from '../data/places';
import { position, spin } from './ephemeris';
import { DEG } from './units';
import { cross, dot, norm, scale, type Vec3 } from './vec';

const TILT = 23.44 * DEG;
const wrap = (x: number, n: number) => ((((x + n / 2) % n) + n) % n) - n / 2;
/** Declination, and the longitude the Sun is straight over, degrees. */
export function sunOver(ms: number): { dec: number; lon: number } {
  const s = spin('earth', ms), d = norm(scale(position('earth', ms), -1));
  return { dec: Math.asin(dot(d, s.pole)) / DEG, lon: Math.atan2(dot(d, cross(s.pole, s.prime)), dot(d, s.prime)) / DEG };
}
/** Hours by the Sun: 12 when it is due south (or north). */
export const sunTime = (ms: number, lon: number): number => (((12 + (lon - sunOver(ms).lon) / 15) % 24) + 24) % 24;
/** Minutes the Sun runs ahead of steady time. */
export const equation = (ms: number): number => wrap(12 - sunOver(ms).lon / 15 - (ms / 36e5) % 24, 24) * 60;
/** The two causes, minutes: Earth's oval path, and its tilt. Good to about ten seconds. */
export function causes(ms: number): { path: number; tilt: number } {
  const n = (ms - Date.UTC(2000, 0, 1, 12)) / 864e5, L = (280.46 + 0.9856474 * n) * DEG, g = (357.528 + 0.9856003 * n) * DEG;
  const centre = 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), l = L + centre * DEG;
  const ra = Math.atan2(Math.cos(TILT) * Math.sin(l), Math.cos(l));
  return { path: -4 * centre, tilt: 4 * wrap((l - ra) / DEG, 360) };
}
/** Minutes a clock zone is ahead of Greenwich, summer time included. */
export function zoneMinutes(ms: number, tz: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return Math.round((Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!) - Math.floor(ms / 1000) * 1000) / 6e4);
}
export const zoneOf = (p: Place): string => p.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Clocks' winter setting, minutes. */
export function standard(ms: number, tz: string): number {
  const y = new Date(ms).getUTCFullYear();
  return Math.min(zoneMinutes(Date.UTC(y, 0, 1), tz), zoneMinutes(Date.UTC(y, 6, 1), tz));
}
/** How far the sundial is ahead of the clock, minutes, and the three reasons. */
export function gap(ms: number, p: Place): { total: number; sun: number; place: number; summer: number } {
  const tz = zoneOf(p), std = standard(ms, tz);
  const sun = equation(ms), place = wrap(4 * p.lon - std, 1440), summer = std - zoneMinutes(ms, tz);
  return { total: sun + place + summer, sun, place, summer };
}
/** Midnight UTC of a day of the year, moved so that the clocks at the place say `hour`. */
export function clockMoment(year: number, day: number, hour: number, tz: string): number {
  const t = Date.UTC(year, 0, 1) + (Math.round(day) * 24 + hour) * 36e5;
  return t - zoneMinutes(t - zoneMinutes(t, tz) * 6e4, tz) * 6e4;
}
export const hhmm = (h: number): string => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** East, north, up. */
export type Local = Vec3;
export function sunLocal(lat: number, dec: number, hourAngle: number): Local {
  const [f, d, h] = [lat * DEG, dec * DEG, hourAngle * DEG];
  return [-Math.cos(d) * Math.sin(h), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(h), Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(h)];
}
/** Below this latitude the slanted edge would lie almost flat, so it is held up on legs. */
export const LOW = 15;
export interface Dial { lat: number; /** Ends of the edge that casts the time, lower end first. */ from: Local; to: Local; raised: boolean }
/** A flat dial one unit in radius. Its edge is parallel to Earth's axis. */
export function dial(lat: number): Dial {
  const s = lat < 0 ? -1 : 1, a = Math.abs(lat) * DEG, raised = Math.abs(lat) < LOW, L = raised ? 1.1 : 0.8;
  const from: Local = raised ? [0, -s * 0.55 * Math.cos(a), 0.3] : [0, 0, 0];
  return { lat, from, to: [0, from[1] + s * L * Math.cos(a), from[2] + L * Math.sin(a)], raised };
}
/** Where a point's shadow lands on the flat dial. Null with the Sun down. */
export function shadow(p: Local, sun: Local): [number, number] | null {
  if (sun[2] < 0.01) return null;
  const t = p[2] / sun[2];
  return [p[0] - sun[0] * t, p[1] - sun[1] * t];
}
/** The line on the dial for an hour by the Sun, from the middle out to the rim. Null if the Sun is never up then. */
export function hourLine(d: Dial, hour: number): [[number, number], [number, number]] | null {
  const H = (hour - 12) * 15;
  for (const dec of [0, 23, -23]) {
    const sun = sunLocal(d.lat, dec, H), b = shadow(d.to, sun), a = shadow(d.from, sun);
    if (!a || !b || sun[2] < 0.05) continue;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-9) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as const, m = a[0] * u[0] + a[1] * u[1], c = m * m - (a[0] ** 2 + a[1] ** 2 - 1);
    if (c <= 0) return null;
    const at = (t: number): [number, number] => [a[0] + u[0] * t, a[1] + u[1] * t];
    return [d.raised ? at(-m - Math.sqrt(c)) : a, at(-m + Math.sqrt(c))];
  }
  return null;
}
/** Hours of the day that get a line. */
export const hours = (d: Dial): number[] => Array.from({ length: 24 }, (_, h) => h).filter((h) => hourLine(d, h));

/** A paper sundial to print, cut and fold, as an A4 picture. Null too near the equator, where the pattern would be flat. */
export function pattern(lat: number, note: string): string | null {
  if (Math.abs(lat) < LOW) return null;
  const d = dial(lat), R = 80, cx = 105, cy = 100, s = lat < 0 ? -1 : 1;
  // Drawn with the pole side up. In the south that is a half turn: north is at the bottom.
  const X = (x: number) => (cx + s * x * R).toFixed(1), Y = (y: number) => (cy - s * y * R).toFixed(1);
  const a = Math.abs(lat) * DEG, base = Math.min(62, 88 / Math.tan(a)), high = base * Math.tan(a), gx = cx - base / 2, gy = 284 - 12;
  const text = (x: number | string, y: number | string, t: string, size = 5, more = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" ${more}>${t}</text>`;
  const clean = note.replace(/[&<>"]/g, '');
  const lines = hours(d).map((h) => { const [p, q] = hourLine(d, h)!; return `<path d="M${X(p[0])} ${Y(p[1])}L${X(q[0] * 0.86)} ${Y(q[1] * 0.86)}"/>`; }).join('');
  const names = hours(d).map((h) => { const q = hourLine(d, h)![1]; return text(X(q[0] * 0.93), Number(Y(q[1] * 0.93)) + 2, String(h)); }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297" font-family="sans-serif"><rect width="210" height="297" fill="#fff"/><g fill="none" stroke="#000" stroke-width="0.4"><circle cx="${cx}" cy="${cy}" r="${R}"/><circle cx="${cx}" cy="${cy}" r="${R * 0.86}"/>${lines}`
    + `<path d="M${gx} ${gy}h${base.toFixed(1)}V${(gy - high).toFixed(1)}Z"/><path stroke-dasharray="2 1.5" d="M${gx} ${gy}h${base.toFixed(1)}"/><path d="M${gx} ${gy}l4 9h${(base - 8).toFixed(1)}l4 -9"/></g><path d="M${cx} ${Y(0)}V${(cy - base).toFixed(1)}" stroke="#000" stroke-width="1.2"/>`
    + `${names}${text(cx, 11, `A sundial for ${clean}`, 6)}${text(cx, 17, `Point this edge to true ${s > 0 ? 'north' : 'south'}. It shows time by the Sun, not by the clock.`, 3.6)}${text((gx + base * 0.66).toFixed(1), gy - 4, 'Cut out. Fold on the dashes.', 2.8)}${text(cx, gy + 6, 'glue under the thick line', 2.6)}</svg>`;
}
