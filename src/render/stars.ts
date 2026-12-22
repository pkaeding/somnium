import * as THREE from 'three';
import type { CatalogMeta, StarCatalog } from '../core/stars';
import { bvToKelvin, kelvinToRgb, UNKNOWN_DISTANCE_PC } from '../core/stars';
import type { Frame, Layer, Quality } from './frame';
import { ORDER, skyMaterial, STAR_LOOK, STAR_SPRITE, v3 } from './util';

/** Catalogue stars. Brightness is worked out from the viewer's real position, so any vantage point is right. */
export class StarLayer implements Layer {
  readonly object: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(cat: StarCatalog, quality: Quality) {
    // Sorted brightest first, so a prefix is a sensible reduced set.
    const n = quality === 'low' ? 45000 : cat.count;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cat.position.subarray(0, n * 3), 3));
    g.setAttribute('absMag', new THREE.BufferAttribute(cat.absMag.subarray(0, n), 1));
    const color = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.set(kelvinToRgb(bvToKelvin(cat.bv[i]!)), i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    this.object = new THREE.Points(g, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uLimit: { value: 6.5 }, uScale: { value: 1 }, uAway: { value: 0 }, uHide: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: /* glsl */ `
        attribute float absMag; attribute vec3 color;
        uniform vec3 uEye; uniform vec4 uHide; uniform float uLimit, uScale, uAway;
        varying vec4 vColor; varying float vSize;
        ${STAR_LOOK}
        void main() {
          bool unknown = dot(position, position) > ${(UNKNOWN_DISTANCE_PC ** 2).toExponential()};
          vec3 rel = unknown ? position : position - uEye;
          float d = length(rel);
          float mag = absMag + 5.0 * log2(max(d, 1e-6) / 10.0) * 0.30103;
          vec2 look = starLook(mag, uLimit, uScale);
          if (unknown) look.y *= 1.0 - uAway;
          if (d < 0.004 || distance(position, uHide.xyz) < uHide.w) look.y = 0.0; // drawn as a sphere instead
          vSize = look.x; vColor = vec4(mix(vec3(1.0), color, 0.8), look.y);
          gl_PointSize = look.x;
          gl_Position = look.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vColor; varying float vSize;
        ${STAR_SPRITE}
        void main() {
          float s = starSprite(gl_PointCoord, vSize);
          // The core of a bright star saturates to white, as in the eye.
          gl_FragColor = vec4(mix(vColor.rgb, vec3(1.0), smoothstep(0.6, 1.0, s) * 0.6), s * vColor.a);
          #include <colorspace_fragment>
        }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.stars;
  }

  /** Suppress catalogue stars around a point (pc) that another layer draws properly. */
  hideNear(p: readonly [number, number, number], radius: number): void {
    (this.object.material.uniforms.uHide!.value as THREE.Vector4).set(...p, radius);
  }

  update(f: Frame): void {
    this.object.visible = f.options.stars;
    const u = this.object.material.uniforms;
    (u.uEye!.value as THREE.Vector3).set(...f.eyePc);
    u.uLimit!.value = f.limitMag;
    u.uScale!.value = f.pixelRatio;
    // Stars with no measured distance would hang in front of you forever; let them go as you leave.
    u.uAway!.value = THREE.MathUtils.smoothstep(Math.hypot(...f.eyePc), 5, 60);
  }
}

/** Stick figures joined star to star in 3D, so they warp as you move. */
export class ConstellationLayer implements Layer {
  readonly object: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Index of the highlighted constellation in meta.constellations, or -1. */
  highlight = -1;

  constructor(cat: StarCatalog, meta: CatalogMeta) {
    const pos: number[] = [];
    const id: number[] = [];
    meta.constellations.forEach((c, k) => {
      for (const line of c.lines) for (let i = 1; i < line.length; i++) {
        for (const s of [line[i - 1]!, line[i]!]) {
          pos.push(cat.position[s * 3]!, cat.position[s * 3 + 1]!, cat.position[s * 3 + 2]!);
          id.push(k);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('cid', new THREE.Float32BufferAttribute(id, 1));
    this.object = new THREE.LineSegments(g, skyMaterial({
      uniforms: { uEye: { value: new THREE.Vector3() }, uAlpha: { value: 0 }, uHi: { value: -1 } },
      vertexShader: /* glsl */ `
        attribute float cid; uniform vec3 uEye; uniform float uAlpha, uHi; varying float vA;
        void main() {
          vec3 rel = position - uEye; float d = length(rel);
          vA = uAlpha * (abs(cid - uHi) < 0.5 ? 2.2 : 1.0);
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (rel / d), 1.0);
        }`,
      fragmentShader: `varying float vA; void main() { gl_FragColor = vec4(0.45, 0.66, 1.0, vA); }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.skyLines;
  }
  update(f: Frame): void {
    const u = this.object.material.uniforms;
    // Lines fade in daylight with the stars they join.
    const night = THREE.MathUtils.smoothstep(f.limitMag, 1, 4.5);
    const alpha = f.options.constellations ? 0.38 * night : 0;
    this.object.visible = alpha > 0.005;
    u.uAlpha!.value = alpha;
    u.uHi!.value = this.highlight;
    (u.uEye!.value as THREE.Vector3).copy(v3(f.eyePc));
  }
}
