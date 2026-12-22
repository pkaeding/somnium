import * as THREE from 'three';
import { orbit, place, ratio, type World } from '../core/hunt';
import { LINEUP_AT } from '../core/lineup';
import { kelvinToRgb } from '../core/stars';
import { kmToAu } from '../core/units';
import { add, dist, scale, type Vec3 } from '../core/vec';
import { makeGlare, makeGlobe, makeStarBall } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { toRender } from './util';

/** An empty place to put the star. Its +z side faces us. */
export const HUNT_AT = LINEUP_AT;
/** The wobble is a diagram: circles of this many star radii, whatever the true sizes. */
export const DIAGRAM = { planet: 4.2, star: 0.55 };
export const starKm = (w: World): number => w.sr * 695700;

/** A star with one planet, seen as our telescope would see it, or as a diagram of the pair circling each other. */
export class HuntLayer implements Layer {
  readonly object = new THREE.Group();
  world: World | null = null;
  phase = 0;
  mode: 'dip' | 'wobble' = 'dip';
  private shown: World | null = null;
  private star!: ReturnType<typeof makeStarBall>;
  private glare!: ReturnType<typeof makeGlare>;
  private planet!: ReturnType<typeof makeGlobe>;
  constructor(private readonly quality: Quality) {}

  /** Middle of the star and of the planet, in star radii from the middle of the picture. */
  spots(eyeRadii: number): { star: Vec3; planet: Vec3; swell: number } {
    const w = this.world!, t = this.phase * 2 * Math.PI;
    if (this.mode === 'wobble') return { star: [-Math.sin(t) * DIAGRAM.star, 0, -Math.cos(t) * DIAGRAM.star], planet: [Math.sin(t) * DIAGRAM.planet, 0, Math.cos(t) * DIAGRAM.planet], swell: 1 };
    // From light years away there is no perspective. Draw the planet just in front of the star or behind it, at the
    // size and place it would have on the star's disc.
    const p = place(w, this.phase), z = Math.sign(p.z || 1) * Math.min(orbit(w), 1.3 + ratio(w)), k = (eyeRadii - z) / eyeRadii;
    return { star: [0, 0, 0], planet: [p.x * k, p.y * k, z], swell: k };
  }
  update(f: Frame): void {
    this.object.visible = this.world !== null;
    if (!this.world) return;
    if (this.shown !== this.world) {
      this.object.clear();
      for (const m of this.shown ? [this.star, this.glare, this.planet] : []) { m.geometry.dispose(); m.material.dispose(); }
      const color = new THREE.Color(...kelvinToRgb(this.world.kelvin)).lerp(new THREE.Color('white'), 0.12);
      this.star = makeStarBall(color, this.quality);
      this.glare = makeGlare(color);
      this.planet = makeGlobe({ color: '#7d8aa0', seed: 3 }, this.quality);
      this.object.add(this.star, this.glare, this.planet);
      this.shown = this.world;
    }
    const R = starKm(this.world), at = (p: Vec3) => toRender(add(HUNT_AT, scale(p, kmToAu(R))), f.eye);
    const s = this.spots(dist(f.eye, HUNT_AT) / kmToAu(R)), star = at(s.star), planet = at(s.planet);
    const r = R * (this.mode === 'wobble' ? Math.max(0.22, ratio(this.world)) : ratio(this.world) * s.swell);
    this.star.matrix.makeScale(R, R, R).setPosition(star);
    this.planet.matrix.makeScale(r, r, r).setPosition(planet);
    this.star.matrixWorldNeedsUpdate = this.planet.matrixWorldNeedsUpdate = true;
    if (this.star.material.uniforms.uTime) this.star.material.uniforms.uTime.value = f.t;
    (this.planet.material.uniforms.uSun?.value as THREE.Vector3 | undefined)?.copy(star);
    this.glare.material.uniforms.uGain!.value = this.mode === 'wobble' ? 0.4 : 0.2;
    this.glare.position.copy(star);
    this.glare.quaternion.copy(f.camera.quaternion);
    this.glare.scale.setScalar(R * 1.5);
    this.glare.material.uniforms.uDisc!.value = 1 / 1.5;
  }
}
