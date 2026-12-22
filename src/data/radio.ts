/** Made by scripts/build-radio.mjs. */
/** Messages sent on purpose: [target, right ascension, declination, light-years, year sent, message]. */
export const MESSAGES: readonly (readonly [string, number, number, number, number, string])[] = [
  ["M13",250.4218,36.4599,23200,1974.88,"Arecibo message"],
  ["Altair",297.6958,8.8683,16.7,1983.62,"Message to Altair"],
  ["16 Cygni A",295.4542,50.5251,68.8,1999.39,"Cosmic Call"],
  ["15 Sagittae",301.026,17.0702,58,1999.49,"Cosmic Call"],
  ["HD 178428",286.9888,16.8534,69.9,1999.49,"Cosmic Call"],
  ["Gliese 777",300.9056,29.8968,51.7,1999.5,"Cosmic Call"],
  ["HD 197076",310.1881,19.9355,68.3,2001.66,"Teen Age Message"],
  ["47 Ursae Majoris",164.8668,40.4303,45.9,2001.67,"Teen Age Message"],
  ["37 Geminorum",103.8278,25.3757,56.2,2001.67,"Teen Age Message"],
  ["HD 126053",215.8137,1.2416,56.1,2001.67,"Teen Age Message"],
  ["HD 76151",133.5748,-5.4345,56.7,2001.68,"Teen Age Message"],
  ["HD 193664",304.3788,66.8537,57.3,2001.68,"Teen Age Message"],
  ["Gliese 49",15.6599,62.345,32.5,2003.51,"Cosmic Call 2"],
  ["Gliese 208",84.1291,11.3279,36.7,2003.51,"Cosmic Call 2"],
  ["55 Cancri",133.1494,28.3308,40.3,2003.51,"Cosmic Call 2"],
  ["HD 10307",25.4457,42.6134,41.5,2003.51,"Cosmic Call 2"],
  ["Polaris",37.9462,89.2641,432.6,2008.09,"Across the Universe"],
  ["Gliese 581",229.8618,-7.7223,20.3,2008.77,"A Message From Earth"],
  ["Kappa¹ Ceti",49.8404,3.3702,29.8,2009.86,"RuBisCo Stars"],
  ["Luyten’s Star",111.8521,5.2258,12.4,2017.79,"Sónar Calling"],
];
/**
 * One planet for each nearby star with a world probably small enough to be rocky and getting between a quarter
 * and 1.7 times Earth's sunlight: [planet, right ascension, declination, light-years, sunlight against Earth's, how many such planets].
 */
export const WORLDS: readonly (readonly [string, number, number, number, number, number])[] = [
  ["Proxima b",217.3935,-62.6762,4.2,0.64,1],
  ["Ross 128 b",176.9376,0.7993,11,1.38,1],
  ["Gliese 725 B c",280.6954,59.6271,11.6,0.47,1],
  ["GJ 1061 c",54.0032,-44.5143,12,1.4,2],
  ["Luyten b",111.8521,5.2258,12.4,1.06,1],
  ["Teegarden’s Star b",43.2691,16.8649,12.5,1.08,2],
  ["Wolf 1061 c",247.5748,-12.6677,14,1.3,1],
  ["GJ 1002 b",1.6765,-7.5462,15.8,0.67,2],
  ["GJ 3378 b",90.2951,59.5932,25.2,0.91,1],
  ["Wolf 1069 b",306.5242,58.5753,31.3,0.65,1],
  ["L 98-59 f",124.5329,-68.3145,34.6,1.1,1],
  ["Gliese 12 b",3.9579,13.5576,39.8,1.62,1],
  ["TRAPPIST-1 d",346.6264,-5.0435,40.5,1.11,4],
  ["TOI-700 d",97.0957,-65.5786,101.5,0.85,2],
  ["TOI-6002 b",299.6143,32.2872,104.5,1.68,1],
  ["LP 890-9 c",64.1309,-28.3158,105.8,0.91,1],
];
