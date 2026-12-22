import type * as THREE from 'three';
import type { BodyId } from '../data/bodies';
import type { Spin } from '../core/ephemeris';
import type { SiteState, Site, View, Pose } from '../core/view';
import type { Vec3 } from '../core/vec';

/** Everything the viewer can switch on or off. Scenes set these; the UI shows some of them. */
export interface Options {
  stars: boolean;
  /** Faintest star magnitude drawn in a dark sky. */
  limitMag: number;
  /** Faintest magnitude an instrument shows, in place of the usual allowance for zooming in. */
  reach: number | null;
  galaxy: boolean;
  dust: boolean;
  constellations: boolean;
  constellationNames: boolean;
  starNames: boolean;
  bodyNames: boolean;
  orbits: boolean;
  /** Draw only these bodies, to keep a demonstration uncluttered. */
  only: BodyId[] | null;
  /** How many times larger than life the planets are drawn. */
  enlarge: number;
  /** Further enlargement of our Moon alone, for diagrams where its lit half has to be visible. */
  moonScale: number;
  /** Vertical exaggeration of orbital tilt. 1 is real. */
  tilt: number;
  /** How many times too wide Earth's yearly circle is, as far as the stars are concerned. Only from the ground. */
  sway: number;
  /** The row on show has its sizes squeezed together to fit. Only says so on screen. */
  evened: boolean;
  eclipticPlane: boolean;
  eclipticLine: boolean;
  equatorLine: boolean;
  galacticLine: boolean;
  atmosphere: boolean;
  ground: boolean;
  shadows: boolean;
  meteors: boolean;
  armNames: boolean;
  /** Nebulae, clusters, other galaxies and black holes. */
  deepSky: boolean;
}
export const DEFAULT_OPTIONS: Options = {
  stars: true, limitMag: 6.5, reach: null, galaxy: true, dust: true,
  constellations: false, constellationNames: false, starNames: false, bodyNames: true,
  orbits: true, only: null, enlarge: 1, moonScale: 1, tilt: 1, sway: 1, evened: false,
  eclipticPlane: false, eclipticLine: false, equatorLine: false, galacticLine: false,
  atmosphere: true, ground: true, shadows: false, meteors: false, armNames: false, deepSky: true,
};

export type Quality = 'low' | 'medium' | 'high';

/** Per-frame snapshot handed to every layer. */
export interface Frame {
  ms: number;
  dt: number;
  /** Real seconds since start, for animation that is not astronomy. */
  t: number;
  view: View;
  pose: Pose;
  eye: Vec3;
  eyePc: Vec3;
  /** Galactocentric kpc. */
  eyeGc: Vec3;
  /** Eye to Sun, AU. */
  sunDist: number;
  camera: THREE.PerspectiveCamera;
  width: number;
  height: number;
  pixelRatio: number;
  options: Options;
  /** Displayed (possibly exaggerated) positions, AU. */
  pos: Map<BodyId, Vec3>;
  spin: Map<BodyId, Spin>;
  /** Set when standing on something and not in transit. */
  site: { site: Site; state: SiteState; /** Degrees above the horizon. */ sunAlt: number; /** Direction to the local sun. */ sunDir: Vec3; covered: number } | null;
  /** Faintest star visible right now, after twilight. */
  limitMag: number;
  /** 0..1 fade-in of ground and air after landing. */
  arrival: number;
  /** World radians per pixel at the centre of view. */
  radPerPx: number;
}

export interface Layer {
  update(f: Frame): void;
}
