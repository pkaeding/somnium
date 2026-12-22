/** The life of a star, from a collapsing cloud to whatever is left. Pure: no drawing. */
import { TRACKS, type TrackRow } from '../data/startracks';
import { schwarzschildAu } from './blackhole';
import { KM_PER_AU } from './units';

export const SUN_KM = 695700;
const KM_PER_YEAR_AT_1KMS = 3.156e7;
/** Gas shed by a dying Sun-like star drifts off at about this speed; a supernova throws it far faster. km/s */
const DRIFT = 25;
const BLAST = 6000;
/** Years before the wreckage has swept up enough gas to be slowed. */
const BRAKE = 300;

export interface Stage {
  id: 'birth' | 'main' | 'giant' | 'helium' | 'giant2' | 'shedding' | 'dwarf' | 'blast' | 'neutron' | 'hole';
  name: string;
  text: string;
  /** Range of steps in the track, or null for what comes after it ends. */
  steps: readonly [number, number] | null;
}
export interface LifeStar { id: string; label: string; short: string; track: readonly TrackRow[]; stages: readonly Stage[] }
export interface LifeState {
  stage: Stage;
  years: number;
  mass: number;
  lum: number;
  kelvin: number;
  radiusKm: number;
  core: 'star' | 'neutron' | 'hole';
  /** Gas thrown off: its radius, how brightly it glows (0..1) and what sort it is. */
  shell: { km: number; glow: number; kind: 'drift' | 'blast'; /** Years since it left. */ since: number } | null;
}

const birth: Omit<Stage, 'steps'> = { id: 'birth', name: 'Taking shape', text: 'A clump of cold gas has fallen together under its own weight. It shines because squeezing gas heats it. The nuclear fire in the middle has yet to settle in.' };
const st = (s: Omit<Stage, 'steps'>, steps: Stage['steps']): Stage => ({ ...s, steps });
const lightStages = (last: number, shedTo: number, big: boolean): Stage[] => [
  st(birth, [1, 202]),
  st({ id: 'main', name: 'Burning hydrogen', text: big ? 'Hydrogen turns to helium in the middle. A heavier star has more fuel, but burns it hundreds of times faster.' : 'Hydrogen turns to helium in the middle, and has done for 4.6 billion years. The star slowly brightens as it goes: in a billion years or so Earth will probably be too hot for oceans.' }, [202, 454]),
  st({ id: 'giant', name: 'First swelling', text: 'The hydrogen in the middle has run out. The core shrinks and heats up, the layers around it burn harder, and the outside swells and cools to red.' }, [454, 605]),
  st({ id: 'helium', name: 'Burning helium', text: 'The core is hot enough to turn helium into carbon and oxygen, the stuff we are made of. The star settles down again for a while.' }, [605, 707]),
  st({ id: 'giant2', name: 'Second swelling', text: 'The helium in the middle has run out too. The star swells further than before, throbs, and starts to blow its outer layers away.' }, [707, 1409]),
  st({ id: 'shedding', name: 'Letting go', text: 'The last of the outside drifts off and leaves the hot core bare. Its light makes the gas glow: a planetary nebula, which has nothing to do with planets. The glow lasts some tens of thousands of years.' }, [1409, shedTo]),
  st({ id: 'dwarf', name: 'White dwarf', text: 'What is left is a hot ember about as wide as Earth, with no fire in it. It will cool for longer than the universe has existed.' }, [shedTo, last]),
];

export const LIFE_STARS: readonly LifeStar[] = [
  { id: '0.3', label: 'Red dwarf, a third of the Sun’s mass', short: 'Red dwarf', track: TRACKS['0.3']!, stages: [
    st(birth, [1, 202]),
    st({ id: 'main', name: 'Burning hydrogen', text: 'Small, dim and thrifty. It stirs its gas right through, so it can burn nearly all of it. No red dwarf has ever died of old age: the universe is only 13.8 billion years old. The model used here stops while it is still burning.' }, [202, 353]),
  ] },
  { id: '1', label: 'A star like the Sun', short: 'Like the Sun', track: TRACKS['1']!, stages: lightStages(1710, 1619, false) },
  { id: '5', label: 'Five times the Sun’s mass', short: '5 Suns', track: TRACKS['5']!, stages: lightStages(1710, 1705, true) },
  { id: '15', label: 'Fifteen times the Sun’s mass', short: '15 Suns', track: TRACKS['15']!, stages: [
    st(birth, [1, 202]),
    st({ id: 'main', name: 'Burning hydrogen', text: 'Blue-white, tens of thousands of times brighter than the Sun, and gone in about 12 million years. Orion’s brightest stars are like this.' }, [202, 454]),
    st({ id: 'giant', name: 'Red supergiant', text: 'It swells enormously and burns helium, then heavier and heavier things in the middle, until the core is iron. Iron gives no more heat. Betelgeuse is at this stage.' }, [454, 808]),
    st({ id: 'blast', name: 'Supernova', text: 'The core falls in on itself in less than a second and the rest is blown apart. For weeks it outshines a billion Suns. The wreck is still spreading and glowing thousands of years later.' }, null),
    st({ id: 'neutron', name: 'Neutron star', text: 'The crushed core: heavier than the Sun, yet only about 24 km wide. The gas has thinned out into space, carrying new elements that later stars and planets are made from.' }, null),
  ] },
  { id: '40', label: 'Forty times the Sun’s mass', short: '40 Suns', track: TRACKS['40']!, stages: [
    st(birth, [1, 202]),
    st({ id: 'main', name: 'Burning hydrogen', text: 'Hundreds of thousands of times brighter than the Sun, and gone in under 5 million years. The dinosaurs died out 66 million years ago, so stars like this have come and gone many times since.' }, [202, 454]),
    st({ id: 'giant', name: 'Swelling', text: 'It swells and burns helium. Its own light blows gas away into space. The model stops here, shortly before the end.' }, [454, 631]),
    st({ id: 'hole', name: 'Black hole', text: 'The core is too heavy for anything to stop it falling in. Astronomers think many stars this big go out with little or no explosion. How heavy the hole ends up is uncertain; this one is drawn with the mass of 15 Suns.' }, null),
  ] },
];
export const lifeStar = (id: string): LifeStar => LIFE_STARS.find((s) => s.id === id)!;

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Radius in km from brightness and temperature. */
const radius = (logL: number, logT: number) => SUN_KM * 10 ** (logL / 2 - 2 * (logT - Math.log10(5772)));

function interpolate(t: readonly TrackRow[], col: 0 | 1, x: number): TrackRow {
  let [lo, hi] = [0, t.length - 1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t[m]![col] <= x) lo = m; else hi = m; }
  const [a, b] = [t[lo]!, t[hi]!];
  const lin = (i: 0 | 1 | 2 | 3 | 4, f: number) => a[i] + (b[i] - a[i]) * f;
  const span = Math.log(b[1] / a[1]);
  const f = Math.min(1, Math.max(0, col === 0 ? (x - a[0]) / (b[0] - a[0]) : Math.log(x / a[1]) / span));
  return [lin(0, f), a[1] * Math.exp(span * f), lin(2, f), lin(3, f), lin(4, f)];
}
const driftFrom = (s: LifeStar) => s.track.find((r) => r[0] === 1409)?.[1] ?? Infinity;
const deathYears = (s: LifeStar) => s.track.at(-1)![1];
const blastKm = (yr: number) => BLAST * KM_PER_YEAR_AT_1KMS * (yr < BRAKE ? yr : BRAKE * (yr / BRAKE) ** 0.4);

function onTrack(s: LifeStar, stage: Stage, r: TrackRow): LifeState {
  const [, years, mass, logL, logT] = r;
  const kelvin = 10 ** logT;
  const since = years - driftFrom(s);
  const radiusKm = radius(logL, logT);
  return {
    stage, years, mass, lum: 10 ** logL, kelvin, radiusKm, core: 'star',
    // The gas only glows properly once the bare core is hot enough. Before that it reflects a little light.
    shell: since > 0 ? { km: radiusKm + since * DRIFT * KM_PER_YEAR_AT_1KMS, since, kind: 'drift', glow: (0.15 + 0.85 * smooth(18000, 35000, kelvin)) * (1 - smooth(30000, 70000, since)) } : null,
  };
}
function afterwards(s: LifeStar, stage: Stage, since: number): LifeState {
  const hole = s.stages.at(-1)!.id === 'hole';
  const mass = hole ? 15 : 1.4;
  return {
    stage, years: deathYears(s) + since, mass, lum: 0, kelvin: hole ? 0 : 1e6, core: hole ? 'hole' : 'neutron',
    radiusKm: hole ? schwarzschildAu(mass) * KM_PER_AU : 12,
    shell: hole ? null : { km: radius(s.track.at(-1)![3], s.track.at(-1)![4]) + blastKm(since), since, kind: 'blast', glow: 1 - smooth(1e4, 8e4, since) },
  };
}

/** The star at a place in its story: 2.5 is halfway through the third stage. */
export function lifeAt(s: LifeStar, at: number): LifeState {
  const p = Math.min(s.stages.length, Math.max(0, at));
  const i = Math.min(s.stages.length - 1, Math.floor(p));
  const f = p - i;
  const stage = s.stages[i]!;
  if (stage.steps) return onTrack(s, stage, interpolate(s.track, 0, stage.steps[0] + (stage.steps[1] - stage.steps[0]) * f));
  return afterwards(s, stage, stage.id === 'blast' ? 10 ** (-3 + 7 * f) : 10 ** (4 + 2 * f));
}
/** Where in its story a star is at some age. Past the end of the story it stays at the end. */
export function placeAtAge(s: LifeStar, years: number): number {
  const i = s.stages.findIndex((_, k) => years < lifeAt(s, k + 1 - 1e-9).years);
  if (i < 0) return s.stages.length;
  const { steps } = s.stages[i]!;
  if (steps) return i + Math.min(1 - 1e-9, Math.max(0, (interpolate(s.track, 1, Math.max(years, s.track[0]![1]))[0] - steps[0]) / (steps[1] - steps[0])));
  const lg = Math.log10(Math.max(1e-4, years - deathYears(s)));
  return i + Math.min(1 - 1e-9, Math.max(0, s.stages[i]!.id === 'blast' ? (lg + 3) / 7 : (lg - 4) / 2));
}
/** How long the stage around `at` lasts, and what part of the whole life up to the end of the track that is. */
export function stageLength(s: LifeStar, at: number): { years: number; share: number } | null {
  const { steps } = lifeAt(s, at).stage;
  if (!steps) return null;
  const y = (e: number) => interpolate(s.track, 0, e)[1];
  const years = y(steps[1]) - (steps[0] === 1 ? 0 : y(steps[0]));
  return { years, share: years / deathYears(s) };
}

/** What a close-up should be wide enough to show, km: the star, or the gas while there is some to see. */
export function focusKm(s: LifeStar, at: number): number {
  const l = lifeAt(s, at);
  if (!l.shell && l.core === 'star') return l.radiusKm;
  const f = Math.min(at, s.stages.length) - s.stages.indexOf(l.stage);
  if (l.stage.id === 'hole') {
    const from = lifeAt(s, s.stages.length - 1 - 1e-9).radiusKm;
    return from * (l.radiusKm / from) ** smooth(0, 0.4, f);
  }
  const w = l.stage.id === 'shedding' ? smooth(0, 0.35, f) : l.stage.id === 'blast' ? 1 : 1 - smooth(0, 0.4, f);
  return l.radiusKm * (l.shell!.km / l.radiusKm) ** w;
}
/** A planet's distance grows in step as its star loses weight, if the loss is slow. */
export const widened = (au: number, s: LifeStar, mass: number): number => (au * s.track[0]![2]) / mass;
/** Sizes evened out so that a white dwarf and a supergiant fit in one picture. */
export const evened = (radiusKm: number): number => (radiusKm / SUN_KM) ** 0.2;
