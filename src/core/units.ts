export const DEG = Math.PI / 180;
export const KM_PER_AU = 149597870.7;
export const AU_PER_PC = 206264.80624709636;
export const LY_PER_PC = 3.261563777;
export const AU_PER_LY = AU_PER_PC / LY_PER_PC;
export const AU_PER_KPC = AU_PER_PC * 1000;
export const KM_S_PER_AU_DAY = KM_PER_AU / 86400;
export const LIGHT_AU_PER_DAY = 173.1446326846693;
export const kmToAu = (km: number): number => km / KM_PER_AU;

const group = (v: number): string =>
  v >= 1000 ? Math.round(v).toLocaleString('en-US') : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);

/** Human-readable distance, switching km -> million km -> AU -> light-years. */
export function formatDistance(au: number): string {
  const km = au * KM_PER_AU;
  if (km < 1e6) return `${group(km)} km`;
  if (au < 0.1) return `${group(km / 1e6)} million km`;
  if (au < 10000) return `${group(au)} AU`;
  const ly = au / AU_PER_LY;
  if (ly < 1e6) return `${group(ly)} light-years`;
  return `${group(ly / 1e6)} million light-years`;
}

/** Time light takes to cover a distance. */
export function formatLightTime(au: number): string {
  const s = (au / LIGHT_AU_PER_DAY) * 86400;
  if (s < 120) return `${group(s)} seconds`;
  if (s < 7200) return `${group(s / 60)} minutes`;
  if (s < 172800) return `${group(s / 3600)} hours`;
  if (s < 86400 * 730) return `${group(s / 86400)} days`;
  return `${group(s / 86400 / 365.25)} years`;
}
