import * as THREE from 'three';
import { kelvinToRgb } from '../core/stars';
import { KM_PER_AU } from '../core/units';
import { norm, type Vec3 } from '../core/vec';
import { BODY } from '../data/bodies';
import { makeGlare, makeGlobe, makeStarBall, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { NOISE, ORDER, toRender } from './util';

export interface LifeBall { at: Vec3; km: number; look: 'earth' | 'hole' | number /* kelvin */ }
export interface LifeShell { at: Vec3; km: number; glow: number; kind: 'drift' | 'blast'; since: number }
type Ball = { ball: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; glare: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null; color: THREE.Color };

/** A bubble of gas: brightest at the rim, where we look along the shell, with lumps in it. */
const makeShell = () => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uGlow: { value: 1 }, uBlast: { value: 0 }, uFresh: { value: 0 } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec2 vP; void main() { vP = position.xy * 1.15; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 1.15, 1.0);
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec2 vP; uniform float uGlow, uBlast, uFresh;
      ${NOISE}
      // Light from one side of the shell, front or back.
      vec3 side(vec3 p, float inner) {
        float lumps = fbm(p * 3.0 + 7.0, 5);
        float threads = pow(1.0 - abs(2.0 * fbm(p * 5.0 + 3.0 * lumps, 5) - 1.0), 7.0);
        vec3 calm = mix(vec3(0.05, 0.34, 0.36), vec3(0.62, 0.13, 0.08), smoothstep(0.6, 0.98, inner + 0.5 * (lumps - 0.45))) * (0.1 + 2.6 * lumps * lumps + 0.9 * threads);
        vec3 torn = mix(vec3(1.0, 0.36, 0.12), vec3(0.25, 0.6, 1.0), smoothstep(0.42, 0.62, lumps)) * (0.12 + 2.4 * threads);
        return mix(calm, torn, uBlast);
      }
      void main() {
        #include <logdepthbuf_fragment>
        float wob = (fbm(vec3(vP * 2.5, 4.0), 3) - 0.45) * 0.22;
        float r = length(vP) * (1.0 + wob); if (r > 1.0) discard;
        float z = sqrt(max(1.0 - r * r, 0.0)), hole = mix(0.62, 0.8, uBlast);
        float chord = z - sqrt(max(hole * hole - r * r, 0.0));
        vec3 c = (side(vec3(vP, z), r) + side(vec3(vP, -z), r)) * chord * smoothstep(1.0, 0.9, r);
        c += mix(vec3(0.02, 0.1, 0.12), vec3(0.03, 0.03, 0.06), uBlast) * z * 0.5;
        // In its first months a supernova is a solid, blinding ball.
        c = mix(c, mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.93, 0.82), z) * smoothstep(0.0, 0.55, z) * (0.75 + 0.5 * fbm(vec3(vP * 4.0, 1.0), 4)), uFresh);
        gl_FragColor = vec4(c, uGlow);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = ORDER.glow;
  return m;
};

/** Stars at any moment of their lives, set out by the "life of a star" scene. */
export class LifeLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  balls: LifeBall[] = [];
  shells: LifeShell[] = [];
  private stars: Ball[] = [];
  private extra = new Map<'earth', Ball>();
  private gas: ReturnType<typeof makeShell>[] = [];
  constructor(private readonly quality: Quality) {}

  private star(): Ball {
    const color = new THREE.Color();
    const b = { ball: makeStarBall(color, this.quality), glare: makeGlare(new THREE.Color()), color };
    this.object.add(b.ball, b.glare);
    return b;
  }
  private get(look: LifeBall['look'], i: number): Ball {
    if (look !== 'earth') return (this.stars[i] ??= this.star());
    let b = this.extra.get(look);
    if (!b) {
      const e = BODY.earth;
      b = { ball: makeGlobe({ color: e.color, texture: e.texture, earth: true, seed: 1, air: [0.25, 0.45, 0.9] }, this.quality), glare: null, color: new THREE.Color() };
      this.object.add(b.ball);
      this.extra.set(look, b);
    }
    return b;
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    for (const o of this.object.children) o.visible = false;
    // See LineupLayer: shrink everything toward the eye when distances get too big for the graphics card.
    const k = Math.min(1, 1e8 / (f.view.mode === 'orbit' ? f.view.dist * KM_PER_AU : 1));
    const a = f.t * 0.12;
    const spin = spinMatrix({ pole: norm([0.25, 1, 0]), prime: norm([Math.cos(a), -0.25 * Math.cos(a), -Math.sin(a)]) });
    let n = 0;
    for (const { at, km, look } of this.balls) {
      const own = look !== 'earth';
      const { ball, glare, color } = this.get(look, own ? n++ : 0);
      const p = toRender(at, f.eye).multiplyScalar(k);
      const real = km * k;
      const px = Math.asin(Math.min(1, real / p.length())) / f.radPerPx;
      // A star is never too small to see, however far the view pulls back.
      const r = own && look !== 'hole' ? Math.max(real, 1.3 * f.radPerPx * p.length()) : real;
      if (own) color.setRGB(...(look === 'hole' ? ([0, 0, 0] as const) : kelvinToRgb(look))).lerp(new THREE.Color('white'), look === 'hole' ? 0 : 0.12);
      ball.visible = r / p.length() / f.radPerPx > 0.3;
      ball.matrix.copy(spin).scale(new THREE.Vector3(r, r, r)).setPosition(p);
      ball.matrixWorldNeedsUpdate = true;
      const u = ball.material.uniforms;
      if (u.uTime) u.uTime.value = f.t;
      (u.uSun?.value as THREE.Vector3 | undefined)?.set(-0.6, 0.35, 0.75).multiplyScalar(1.5e9).add(p);
      if (!glare) continue;
      if (look === 'hole') (glare.material.uniforms.uColor!.value as THREE.Color).set('#ff9a4a');
      else (glare.material.uniforms.uColor!.value as THREE.Color).copy(color);
      glare.material.uniforms.uGain!.value = (look === 'hole' ? 0.9 : 0.45) * (1 - THREE.MathUtils.smoothstep(px / f.height, 0.42, 0.6));
      glare.visible = ball.visible;
      glare.position.copy(p);
      glare.quaternion.copy(f.camera.quaternion);
      glare.scale.setScalar(r * 1.5);
      glare.material.uniforms.uDisc!.value = 1 / 1.5;
    }
    this.shells.forEach((s, i) => {
      const m = (this.gas[i] ??= makeShell());
      if (!m.parent) this.object.add(m);
      const p = toRender(s.at, f.eye).multiplyScalar(k);
      const r = s.km * k;
      // Once the gas reaches the viewer there is no outline left to draw.
      const glow = s.glow * (1 - THREE.MathUtils.smoothstep(r / p.length(), 0.45, 0.95));
      m.visible = glow > 0.003;
      m.position.copy(p);
      m.quaternion.copy(f.camera.quaternion);
      m.scale.setScalar(r);
      m.material.uniforms.uGlow!.value = glow;
      m.material.uniforms.uBlast!.value = s.kind === 'blast' ? 1 : 0;
      m.material.uniforms.uFresh!.value = s.kind === 'blast' ? 1 - THREE.MathUtils.smoothstep(Math.log10(s.since), -0.8, 0.9) : 0;
    });
  }
}
