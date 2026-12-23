/** Why an endless, ageless universe full of stars would have no night. Distances in steps; one step is one shell. */
/** Stars in a cube one step on a side, and how many steps before half or more of the sky is star. All made up, to fill the sky in a few dozen steps. */
export const CROWD = 0.5;
export const REACH = 11;
/** Radius of a star, in steps, that gives that reach. */
export const STAR = Math.sqrt(1 / (CROWD * Math.PI * REACH));
export const STEPS = 45;

/** Share of the sky covered by stars out to this many steps. */
export const covered = (steps: number): number => 1 - Math.exp(-steps / REACH);
/** Stars in one shell, and the share of sky they would cover if none hid another: the same for every shell. */
export const inShell = (k: number): number => CROWD * (4 / 3) * Math.PI * (k ** 3 - (k - 1) ** 3);
export const shellShare = (k: number): number => { let s = 0; const n = 40; for (let i = 0; i < n; i++) { const r = k - 1 + (i + 0.5) / n; s += CROWD * 4 * Math.PI * r * r * (Math.PI * STAR ** 2) / (4 * Math.PI * r * r) / n; } return s; };

export interface Field { count: number; /** Direction and distance. */ dir: Float32Array; far: Float32Array; /** A number from 0 to 1 for colour. */ tint: Float32Array }
/** Stars scattered evenly, farthest first so that near ones are drawn over them. */
export function scatterStars(steps = STEPS, seed = 5): Field {
  let s = seed;
  const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const near = STAR * 4, count = Math.round(CROWD * (4 / 3) * Math.PI * (steps ** 3 - near ** 3));
  const far = Float32Array.from({ length: count }, () => Math.cbrt(near ** 3 + (steps ** 3 - near ** 3) * roll())).sort().reverse();
  const dir = new Float32Array(count * 3), tint = new Float32Array(count);
  for (let i = 0; i < count; i++) { const z = 2 * roll() - 1, a = 2 * Math.PI * roll(), r = Math.sqrt(1 - z * z); dir.set([r * Math.cos(a), z, r * Math.sin(a)], i * 3); tint[i] = roll(); }
  return { count, dir, far, tint };
}

/** The real universe. Stars per cubic light-year, averaged over all space, from about a billion in each cube 3.26 million light-years on a side. */
export const REAL = { perLy3: 1e9 / 3.26156e6 ** 3, starLy: 3.5e5 / 9.4607e12, age: 1.38e10 };
/** Light-years you would have to see before every line of sight met a star. */
export const realReach = (): number => 1 / (REAL.perLy3 * Math.PI * REAL.starLy ** 2);
/** How many times farther than light has had time to come. */
export const shortBy = (): number => realReach() / REAL.age;
/** How bright a sky all of star would be, in Suns: the Sun's disc fills this share of the whole sky. */
export const SUNS = 1 / ((1 - Math.cos((0.2666 * Math.PI) / 180)) / 2);
