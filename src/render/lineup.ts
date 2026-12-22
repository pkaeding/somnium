import * as THREE from 'three';
import { LINEUP, LINEUP_AT, LINEUP_X } from '../core/lineup';
import { kelvinToRgb } from '../core/stars';
import { KM_PER_AU, kmToAu } from '../core/units';
import { add, norm, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import { makeGlare, makeGlobe, makeStarBall, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { toRender } from './util';

export const lineupPos = (i: number): Vec3 => add(LINEUP_AT, [kmToAu(LINEUP_X[i]!), 0, 0]);

/** The row of worlds, stars and black holes for the size scene. Built the first time it is wanted. */
export class LineupLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  private items: { ball: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; glare: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null }[] = [];
  constructor(private readonly quality: Quality) {}

  private build(): void {
    this.items = LINEUP.map((it, i) => {
      const { look } = it;
      const planet = typeof look === 'object' && 'body' in look && look.body !== 'sun' ? BODY[look.body] : null;
      if (planet) {
        const ball = makeGlobe({ color: planet.color, texture: planet.texture, earth: planet.id === 'earth', seed: i, air: planet.id === 'earth' ? [0.25, 0.45, 0.9] : undefined }, this.quality);
        this.object.add(ball);
        return { ball, glare: null };
      }
      const kelvin = typeof look === 'object' && 'kelvin' in look ? look.kelvin : 5772;
      const color = look === 'hole' ? new THREE.Color('#ff9a4a') : new THREE.Color(...kelvinToRgb(kelvin)).lerp(new THREE.Color('white'), 0.12);
      const ball = makeStarBall(look === 'hole' ? new THREE.Color('black') : color, this.quality, it.name === 'Sun' ? BODY.sun.texture : undefined);
      const glare = makeGlare(color);
      this.object.add(ball, glare);
      return { ball, glare };
    });
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.items.length) this.build();
    // A picture looks the same if everything in it shrinks toward the eye together. Do that when the
    // row gets so large that the graphics card would run out of digits.
    const near = f.view.mode === 'orbit' ? f.view.dist * KM_PER_AU : 1;
    const k = Math.min(1, 1e8 / near);
    const a = f.t * 0.12;
    const spin = spinMatrix({ pole: norm([0.25, 1, 0]), prime: norm([Math.cos(a), -0.25 * Math.cos(a), -Math.sin(a)]) });
    this.items.forEach(({ ball, glare }, i) => {
      const r = LINEUP[i]!.radiusKm * k;
      const p = toRender(lineupPos(i), f.eye).multiplyScalar(k);
      const px = Math.asin(Math.min(1, r / p.length())) / f.radPerPx;
      ball.visible = px > 0.3;
      ball.matrix.copy(spin).scale(new THREE.Vector3(r, r, r)).setPosition(p);
      ball.matrixWorldNeedsUpdate = true;
      const u = ball.material.uniforms;
      if (u.uTime) u.uTime.value = f.t;
      // A lamp over the viewer's left shoulder, far enough off that every world is lit alike.
      (u.uSun?.value as THREE.Vector3 | undefined)?.set(-0.6, 0.35, 0.75).multiplyScalar(1.5e9).add(p);
      if (!glare) return;
      // The next one up looms at the edge. Its glow would fog everything, so let it go.
      const gain = LINEUP[i]!.look === 'hole' ? 0.9 : 0.45;
      glare.material.uniforms.uGain!.value = gain * (1 - THREE.MathUtils.smoothstep(px / f.height, 0.42, 0.6));
      glare.visible = ball.visible;
      glare.position.copy(p);
      glare.quaternion.copy(f.camera.quaternion);
      glare.scale.setScalar(r * 1.5);
      glare.material.uniforms.uDisc!.value = 1 / 1.5;
    });
  }
}
