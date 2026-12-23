import * as THREE from 'three';
import type { Frame, Layer } from './frame';
import { STAGE_AT, STAGE_KM } from './stage';
import { ORDER, skyMaterial, toRender } from './util';

/** A crowd of dots on the stage, all of one kind. `at` holds x, y, z for each in stage units; change it in place to move them. */
export interface Motes { at: Float32Array; color: string; /** Pixels across, on a screen 700 pixels high (or wide, if that is less). */ px: number; alpha: number; /** Draw only the first so many. */ count?: number }
type Crowd = THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;

/** Thousands of glowing dots that a scene moves about. */
export class MotesLayer implements Layer {
  readonly object = new THREE.Group();
  sets: Motes[] = [];
  private crowds: Crowd[] = [];
  private crowd(at: Float32Array): Crowd {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
    const c: Crowd = new THREE.Points(g, skyMaterial({
      uniforms: { uFrom: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color() }, uPx: { value: 1 }, uAlpha: { value: 1 } },
      vertexShader: `uniform vec3 uFrom; uniform float uPx; void main() { gl_PointSize = uPx; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (position + uFrom), 1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uAlpha; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(uColor, uAlpha * exp(-r * r * 3.0) * (1.0 - r * r)); }`,
    }));
    c.frustumCulled = false;
    c.renderOrder = ORDER.dots;
    return c;
  }
  update(f: Frame): void {
    this.object.visible = this.sets.length > 0;
    while (this.crowds.length > this.sets.length) this.drop(this.crowds.length - 1);
    const from = toRender(STAGE_AT, f.eye).divideScalar(STAGE_KM);
    this.sets.forEach((s, i) => {
      let c: Crowd | undefined = this.crowds[i];
      if (c && c.geometry.getAttribute('position').array !== s.at) { this.drop(i, false); c = undefined; }
      if (!c) { c = this.crowds[i] = this.crowd(s.at); this.object.add(c); }
      c.geometry.getAttribute('position').needsUpdate = true;
      c.geometry.setDrawRange(0, s.count ?? Infinity);
      const u = c.material.uniforms;
      (u.uFrom!.value as THREE.Vector3).copy(from);
      (u.uColor!.value as THREE.Color).set(s.color);
      u.uPx!.value = Math.max(1.5, (s.px * Math.min(f.width, f.height) * f.pixelRatio) / 700);
      u.uAlpha!.value = s.alpha;
    });
  }
  private drop(i: number, splice = true): void {
    const c = this.crowds[i]!; this.object.remove(c); c.geometry.dispose(); c.material.dispose(); if (splice) this.crowds.splice(i, 1);
  }
}
