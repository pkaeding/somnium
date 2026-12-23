import * as THREE from 'three';
import { SECOND, second, type Swap } from '../core/whatif';
import { orbitNormal } from '../core/kepler';
import { osculatingOrbit } from '../core/ephemeris';
import { addScaled, sub, type Vec3 } from '../core/vec';
import { BODY, type BodyId } from '../data/bodies';
import { makeGlobe, makeRings, placeRings, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { toRender } from './util';

/** Something else in the Moon's place, rings round Earth, or a second moon. The real Moon has to be hidden by the scene. */
export class WhatIfLayer implements Layer {
  readonly object = new THREE.Group();
  swap: Swap | null = null;
  rings = false;
  another = false;
  private readonly globes = new Map<BodyId | 'another', ReturnType<typeof makeGlobe>>();
  private halo: ReturnType<typeof makeRings> | null = null;
  private saturn: ReturnType<typeof makeRings> | null = null;
  constructor(private readonly quality: Quality) {}

  /** Where the stand-in is, AU. */
  at(f: Frame): Vec3 { const e = f.pos.get('earth')!; return addScaled(e, sub(f.pos.get('moon')!, e), this.swap!.far); }
  anotherAt(f: Frame): Vec3 { const e = f.pos.get('earth')!; return addScaled(e, second(sub(f.pos.get('moon')!, e), orbitNormal(osculatingOrbit('moon', f.ms)), f.ms / 864e5), 1); }
  private globe(key: BodyId | 'another', f: Frame, pos: Vec3, size: number): void {
    const id = key === 'another' ? 'moon' : key, b = BODY[id];
    let m = this.globes.get(key);
    if (!m) { m = makeGlobe({ color: b.color, texture: b.texture, rings: id === 'saturn' }, this.quality); this.globes.set(key, m); this.object.add(m); }
    m.visible = true;
    const r = b.radiusKm * size, sun = toRender(f.pos.get('sun')!, f.eye), p = toRender(pos, f.eye), s = f.spin.get(id)!;
    spinMatrix(s, m.matrix).scale(new THREE.Vector3(r, r, r)).setPosition(p);
    m.matrixWorldNeedsUpdate = true;
    (m.material.uniforms.uSun!.value as THREE.Vector3).copy(sun);
    if (id === 'saturn') {
      if (!this.saturn) { this.saturn = makeRings(); this.object.add(this.saturn); }
      this.saturn.visible = true;
      placeRings(this.saturn, s, p, r, sun);
      (m.material.uniforms.uRing!.value as THREE.Vector4).set(...s.pole, r);
      (m.material.uniforms.uRingAt!.value as THREE.Vector3).copy(p);
    }
  }
  update(f: Frame): void {
    this.object.visible = this.swap !== null;
    if (!this.swap) return;
    for (const m of this.globes.values()) m.visible = false;
    for (const m of [this.halo, this.saturn]) if (m) m.visible = false;
    this.globe(this.swap.body, f, this.at(f), 1);
    if (this.another) this.globe('another', f, this.anotherAt(f), SECOND.size);
    if (this.rings) {
      if (!this.halo) { this.halo = makeRings(); this.object.add(this.halo); }
      this.halo.visible = true;
      placeRings(this.halo, f.spin.get('earth')!, toRender(f.pos.get('earth')!, f.eye), BODY.earth.radiusKm, toRender(f.pos.get('sun')!, f.eye));
    }
  }
}
