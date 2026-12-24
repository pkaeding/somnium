import * as THREE from 'three';
import type { Spin } from '../core/ephemeris';
import { LINEUP_AT } from '../core/lineup';
import { kmToAu } from '../core/units';
import { add, scale, type Vec3 } from '../core/vec';
import { BODY, type BodyId } from '../data/bodies';
import { makeGlobe, makeStarBall, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { toRender } from './util';

/** An empty place for diagrams, and its unit of length: one Earth radius. */
export const STAGE_AT = LINEUP_AT;
export const STAGE_KM = BODY.earth.radiusKm;
export const onStage = (p: Vec3): Vec3 => add(STAGE_AT, scale(p, kmToAu(STAGE_KM)));
/** A ball at a place on the stage. Lengths in Earth radii. */
export interface Ball { id: BodyId; pos: Vec3; r: number; spin: Spin; /** Where its light comes from. */ sun: Vec3; ambient?: number; /** Pulled out along x by this much, and in the other ways to match. */ tint?: readonly [number, number, number]; long?: number }

/** Planets, moons and a Sun set out as a diagram, wherever a scene wants them. */
export class StageLayer implements Layer {
  readonly object = new THREE.Group();
  balls: Ball[] = [];
  private made = new Map<string, ReturnType<typeof makeGlobe>>();
  constructor(private readonly quality: Quality) {}
  update(f: Frame): void {
    this.object.visible = this.balls.length > 0;
    for (const m of this.made.values()) m.visible = false;
    let tints = 0;
    for (const b of this.balls) {
      const info = BODY[b.id];
      const key = b.tint ? `tinted${tints++}` : b.id;
      let m = this.made.get(key);
      if (!m) {
        m = b.tint ? makeStarBall(new THREE.Color(), this.quality) : b.id === 'sun' ? makeStarBall(new THREE.Color(1, 0.95, 0.86), this.quality, info.texture)
          : makeGlobe({ color: info.color, texture: info.texture, earth: b.id === 'earth', rings: b.id === 'saturn', air: b.id === 'earth' ? [0.25, 0.45, 0.9] : undefined }, this.quality);
        this.made.set(key, m);
        this.object.add(m);
      }
      m.visible = true;
      if (b.tint) (m.material.uniforms.uColor!.value as THREE.Color).setRGB(...b.tint);
      const r = b.r * STAGE_KM;
      spinMatrix(b.spin, m.matrix).scale(new THREE.Vector3(r, r, r)).setPosition(toRender(onStage(b.pos), f.eye));
      if (b.long) { const at = toRender(onStage(b.pos), f.eye), k = 1 / Math.sqrt(b.long); m.matrix.setPosition(0, 0, 0).premultiply(new THREE.Matrix4().makeScale(b.long, k, k)).setPosition(at); }
      m.matrixWorldNeedsUpdate = true;
      const u = m.material.uniforms;
      if (u.uTime) u.uTime.value = f.t;
      (u.uSun?.value as THREE.Vector3 | undefined)?.copy(toRender(onStage(b.sun), f.eye));
      if (u.uAmbient) u.uAmbient.value = b.ambient ?? 0.05;
    }
  }
}
