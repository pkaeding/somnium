/** What the universe is made of, now and long ago. Pure: no drawing. Today's shares from the Planck satellite's measurements. */
export const NOW = { atoms: 0.049, dark: 0.266, light: 9.2e-5, push: 0.685 } as const;
export type Part = keyof typeof NOW;
/** How long the universe would have taken to grow to this size at today's speed, in billions of years. */
const HUBBLE_GYR = 14.5;
const rate = (a: number) => Math.sqrt((NOW.atoms + NOW.dark) / a ** 3 + NOW.light / a ** 4 + NOW.push);
/** Each part's share of everything when lengths were `a` of today's. */
export function shares(a: number): Record<Part, number> { const e = rate(a) ** 2; return { atoms: NOW.atoms / a ** 3 / e, dark: NOW.dark / a ** 3 / e, light: NOW.light / a ** 4 / e, push: NOW.push / e }; }
/** Age, in billions of years, at a size. */
export function ageAt(a: number): number { let t = 0; const n = 400, lo = Math.log(1e-8), w = (Math.log(a) - lo) / n; for (let i = 0; i < n; i++) t += w / rate(Math.exp(lo + (i + 0.5) * w)); return t * HUBBLE_GYR; }
/** The size at which the push began to win: when growth stopped slowing and sped up. */
export const TURN = ((NOW.atoms + NOW.dark) / (2 * NOW.push)) ** (1 / 3);
