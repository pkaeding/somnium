import * as THREE from 'three';
import { equatorAxes, satellite, SATELLITES, satMag, satPosition, sunlit, type SatGroup } from '../core/satellites';
import { kmToAu } from '../core/units';
import { add, dot, len, norm, scale, sub, type Vec3 } from '../core/vec';
import { DotCloud } from './bodies';
import type { Frame, Layer } from './frame';
import { toRender } from './util';

const COLORS: Record<SatGroup, THREE.Color> = { near: new THREE.Color('#9fdcff'), gps: new THREE.Color('#8fd694'), geo: new THREE.Color('#e79be0') };
const WHITE = new THREE.Color('white');
const CHOSEN = new THREE.Color('#f0c15a');

/** Artificial satellites round Earth. True positions; far larger than life when seen from space. */
export class SatelliteLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  far = false;
  chosen = 'ISS (ZARYA)';
  private dots: DotCloud | null = null;

  /** The chosen satellite's place in the world, AU. */
  where(f: Frame): Vec3 {
    return add(f.pos.get('earth')!, scale(satPosition(satellite(this.chosen), f.ms, equatorAxes(f.spin.get('earth')!.pole)), kmToAu(1)));
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.dots) { this.dots = new DotCloud(SATELLITES.length); this.object.add(this.dots.object); }
    const earth = f.pos.get('earth')!;
    const axes = equatorAxes(f.spin.get('earth')!.pole);
    const toSun = norm(scale(earth, -1));
    const ground = f.view.mode === 'surface';
    SATELLITES.forEach((s, i) => {
      if (s.group !== 'near' && !this.far) { this.dots!.set(i, new THREE.Vector3(), 99, COLORS.near, 0, false); return; }
      const p = satPosition(s, f.ms, axes);
      const at = add(earth, scale(p, kmToAu(1)));
      const lit = sunlit(p, toSun);
      const d = sub(at, f.eye);
      const mine = s.name === this.chosen;
      const phase = Math.acos(Math.max(-1, Math.min(1, dot(toSun, scale(norm(d), -1)))));
      const mag = ground ? satMag(s, len(d) / kmToAu(1), phase) - 2.5 * Math.log10(Math.max(1e-6, lit)) : 99;
      const color = ground ? WHITE : mine ? CHOSEN : COLORS[s.group];
      this.dots!.set(i, toRender(at, f.eye), mag, color, ground ? (mine ? lit * 1.2 : 0) : mine ? 1.8 : lit > 0.5 ? 1.15 : 0.6, true);
    });
    this.dots.commit(f.limitMag, f.pixelRatio);
  }
}
