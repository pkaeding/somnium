import * as THREE from 'three';
import { raDecToWorld } from '../core/frames';
import type { Frame, Layer } from './frame';
import { aimFullscreen, fullscreen, ORDER } from './util';

/** A measured picture of the whole sky, laid over ours. */
export class SkylightLayer implements Layer {
  readonly object = new THREE.Group();
  settled = true;
  visible = false;
  band = 'visible';
  /** Share of the screen, from the left, still showing the sky by eye. */
  split = 0;
  /** For the map of the oldest light: how many times to strengthen its differences. 0 shows a picture as it is. */
  tone = 0;
  private readonly maps = new Map<string, THREE.Texture>();
  private readonly loads = new Map<string, Promise<CanvasImageSource>>();
  private readonly quad;
  constructor() {
    const [x, y, z] = [raDecToWorld(0, 0), raDecToWorld(90, 0), raDecToWorld(0, 90)];
    this.quad = fullscreen(/* glsl */ `
      uniform sampler2D uMap; uniform mat3 uToEq; uniform float uSplit, uTone; varying vec3 vDir; varying vec2 vUv;
      void main() {
        if (vUv.x < uSplit) discard;
        vec3 d = normalize(uToEq * vDir);
        float ra = atan(d.y, d.x) / 6.2831853;
        // Slopes come from the smooth direction, so there is no seam where right ascension wraps round.
        vec2 uv = vec2(0.5 - ra, asin(clamp(d.z, -1.0, 1.0)) / 3.1415927 + 0.5), other = vec2(uv.x + (ra > 0.0 ? 1.0 : 0.0), uv.y);
        vec2 dx = abs(dFdx(uv.x)) < abs(dFdx(other.x)) ? dFdx(uv) : dFdx(other), dy = abs(dFdy(uv.x)) < abs(dFdy(other.x)) ? dFdy(uv) : dFdy(other);
        gl_FragColor = vec4(textureGrad(uMap, uv, dx, dy).rgb, 1.0);
        if (uTone > 0.0) {
          // Black to white spans 0.7 thousandths of a degree, out of 2.7255.
          float x = clamp(0.5 + 0.5 * (gl_FragColor.r * 2.0 - 0.996) * 1.284e-4 * uTone, 0.0, 1.0) * 4.0;
          vec3 a = vec3(0.03, 0.07, 0.32), b = vec3(0.16, 0.42, 0.70), c = vec3(0.74, 0.62, 0.44), d = vec3(0.88, 0.42, 0.14), e = vec3(0.50, 0.05, 0.03);
          gl_FragColor.rgb = x < 1.0 ? mix(a, b, x) : x < 2.0 ? mix(b, c, x - 1.0) : x < 3.0 ? mix(c, d, x - 2.0) : mix(d, e, x - 3.0);
        }
        float edge = abs(vUv.x - uSplit) / fwidth(vUv.x);
        if (uSplit > 0.0 && edge < 2.0) gl_FragColor.rgb = vec3(0.94, 0.76, 0.35);
      }`, { uMap: { value: null }, uToEq: { value: new THREE.Matrix3().set(...x, ...y, ...z) }, uSplit: { value: 0 }, uTone: { value: 0 } }, { blending: THREE.NormalBlending });
    // Over the stars and the Milky Way, under the constellation lines.
    this.quad.renderOrder = ORDER.stars + 5;
    this.object.add(this.quad);
  }
  /** The picture, fetched the first time it is wanted. */
  map(band: string): THREE.Texture {
    let t = this.maps.get(band);
    if (!t) {
      const url = `${import.meta.env.BASE_URL}textures/sky/${band}.jpg`;
      this.loads.set(band, new Promise((done, fail) => { t = new THREE.TextureLoader().load(url, (x) => done(x.image as CanvasImageSource), undefined, () => fail(new Error('Could not load that map of the sky'))); }));
      t = t!;
      t.wrapS = THREE.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = 4;
      this.maps.set(band, t);
    }
    return t;
  }
  picture(band: string): Promise<CanvasImageSource> { this.map(band); return this.loads.get(band)!; }
  update(f: Frame): void {
    this.object.visible = this.visible;
    this.settled = true;
    if (!this.visible) return;
    const t = this.map(this.band);
    const ready = !!t.image;
    this.settled = ready;
    const u = this.quad.material.uniforms;
    if (ready) u.uMap!.value = t;
    this.quad.visible = !!u.uMap!.value;
    // The split is where the hand put it on screen, whatever the panels cover.
    u.uSplit!.value = this.split;
    u.uTone!.value = this.band === 'oldest' ? this.tone : 0;
    aimFullscreen(this.quad.material, f.camera);
  }
}
