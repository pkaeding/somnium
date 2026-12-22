/** Times of the table below, millions of years ago. */
export const STEPS = [16, 15, 14, 10, 6, 5, 3, 2, 1, 0] as const;
type P = readonly [number, number, number];
/**
 * Families of young stars traced back in time: Zucker et al. (2022), Extended Data Table 2.
 * Parsecs, galactic axes (centre, spin, north), relative to the average motion of nearby stars.
 * Each path ends today and starts when the family was born.
 */
export const FAMILIES: readonly { name: string; path: readonly P[] }[] = [
  { name: 'Upper Centaurus Lupus', path: [[40, 19, -24], [44, 14, -20], [48, 9, -17], [64, -11, -3], [81, -32, 10], [86, -37, 14], [95, -47, 20], [99, -51, 23], [104, -56, 26], [109, -61, 29]] },
  { name: 'Lower Centaurus Crux', path: [[31, 6, -18], [32, 0, -16], [39, -27, -9], [45, -54, 0], [47, -61, 1], [51, -74, 5], [53, -80, 7], [54, -87, 9], [57, -93, 11]] },
  { name: 'Ophiuchus', path: [[75, -8, 14], [97, -11, 28], [102, -11, 31], [113, -12, 37], [119, -13, 39], [125, -13, 41], [131, -14, 43]] },
  { name: 'Upper Scorpius', path: [[83, -10, 29], [100, -14, 42], [105, -15, 44], [115, -17, 49], [119, -18, 50], [125, -18, 52], [130, -19, 53]] },
  { name: 'Taurus', path: [[-92, -40, -22], [-96, -32, -25], [-103, -16, -30], [-107, -8, -33], [-111, -1, -35], [-116, 6, -37]] },
  { name: 'Corona Australis', path: [[120, 9, -34], [123, 7, -34], [130, 2, -35], [134, 0, -35], [137, -1, -35], [141, -4, -34]] },
  { name: 'Taurus', path: [[-89, 13, -1], [-92, 9, -2], [-98, 2, -5], [-101, 0, -6], [-104, -4, -8], [-109, -7, -9]] },
  { name: 'Corona Australis', path: [[120, 7, -34], [129, 4, -38], [133, 2, -40], [138, 1, -41], [143, 0, -43]] },
  { name: 'Lupus', path: [[129, -56, 22], [134, -59, 22], [139, -61, 23], [145, -63, 23]] },
  { name: 'Taurus', path: [[-117, 1, -25], [-123, 6, -28], [-129, 10, -30], [-136, 14, -33]] },
  { name: 'Taurus', path: [[-127, 16, -44], [-135, 19, -44], [-143, 21, -43], [-151, 24, -43]] },
  { name: 'Lupus', path: [[126, -48, 24], [132, -50, 25], [139, -52, 25], [146, -54, 25]] },
  { name: 'Taurus', path: [[-108, -12, -39], [-113, -8, -41], [-118, -4, -43], [-123, 0, -45]] },
  { name: 'Lupus', path: [[128, -48, 28], [134, -49, 29], [140, -51, 29], [146, -52, 29]] },
  { name: 'Taurus', path: [[-143, -8, -18], [-152, -6, -19], [-161, -5, -20], [-170, -3, -21]] },
  { name: 'Taurus', path: [[-110, 6, -29], [-116, 9, -32], [-123, 13, -34]] },
  { name: 'Chamaeleon', path: [[86, -152, -43], [84, -156, -47], [82, -161, -51]] },
  { name: 'Taurus', path: [[-141, 8, -46], [-148, 10, -46], [-155, 12, -45]] },
  { name: 'Taurus', path: [[-118, 6, -34], [-123, 12, -36], [-128, 17, -38]] },
  { name: 'Taurus', path: [[-126, 1, -50], [-131, 1, -49], [-136, 2, -49]] },
  { name: 'Chamaeleon', path: [[85, -157, -40], [84, -161, -44], [84, -165, -49]] },
  { name: 'Chamaeleon', path: [[107, -151, -46], [106, -154, -47], [105, -158, -48]] },
  { name: 'Taurus', path: [[-116, 20, -32], [-122, 24, -35]] },
  { name: 'Ophiuchus', path: [[126, -16, 42], [131, -15, 40]] },
];
/**
 * Iron-60 in a crust from the floor of the Pacific: [millions of years ago, atoms per million billion iron atoms].
 * Measured by Wallner et al. (2021); read off the graph in Ertel et al. (2023), so good to about 0.03 either way.
 */
export const IRON: readonly (readonly [number, number])[] = [
  [0.16, 0.48], [0.53, 1.06], [0.91, 0.68], [1.29, 1.17], [1.66, 1.08], [2.05, 1.7], [2.44, 2.44], [2.83, 1.05], [3.24, 1.19], [3.74, 0.64], [4.1, 0.2], [4.36, 0.07],
  [4.78, 0.09], [5.23, 0.01], [5.71, 0.26], [6.24, 0.6], [6.76, 0.28], [7.36, 0.01], [8.02, 0.03], [8.51, 0.05], [8.83, 0.01], [9.16, 0.01], [9.51, 0.01], [9.84, 0.07],
];
