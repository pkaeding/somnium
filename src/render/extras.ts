import * as THREE from 'three';
import { BODY } from '../data/bodies';
import { EXO_SYSTEMS } from '../data/exoplanets';
import { shadowCone } from '../core/eclipse';
import { exoOrigin, exoPlanetOffset, exoSpin, exoStarOffset } from '../core/exo';
import { rng } from '../core/galaxy';
import { orbitPointE, orbitStateE } from '../core/kepler';
import { SWIFT_TUTTLE } from '../core/meteors';
import { reflectedMag } from '../core/photometry';
import { kelvinToRgb } from '../core/stars';
import { AU_PER_PC, KM_PER_AU, kmToAu } from '../core/units';
import { add, cross, dist, len, norm, scale, type Vec3 } from '../core/vec';
import { DotCloud, makeGlare, makeGlobe, makeStarBall, spinMatrix } from './bodies';
import type { Frame, Layer, Quality } from './frame';
import { ORDER, toRender, v3 } from './util';

/** Umbra and penumbra of the Moon and Earth, computed from real sizes and distances. */
export class ShadowLayer implements Layer {
  readonly object = new THREE.Group();
  private readonly meshes: Record<string, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>> = {};
  /** Which body's shadow to draw. */
  caster: 'moon' | 'earth' | 'both' = 'both';
  constructor() {
    const g = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true); // y from -0.5 to 0.5
    for (const [key, color, alpha] of [
      ['moon-umbra', '#ff9d4a', 0.5], ['moon-pen', '#7fa8ff', 0.14], ['earth-umbra', '#ff6a4a', 0.42], ['earth-pen', '#7fa8ff', 0.1],
    ] as const) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: { uR: { value: new THREE.Vector2() }, uColor: { value: new THREE.Color(color) }, uAlpha: { value: alpha } },
        vertexShader: /* glsl */ `
          #include <common>
          #include <logdepthbuf_pars_vertex>
          uniform vec2 uR; varying vec3 vP; varying vec3 vN; varying float vT;
          void main() {
            vT = position.y + 0.5; float r = mix(uR.x, uR.y, vT);
            vec4 w = modelMatrix * vec4(position.x * r, vT, position.z * r, 1.0);
            vP = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z));
            gl_Position = projectionMatrix * viewMatrix * w;
            #include <logdepthbuf_vertex>
          }`,
        fragmentShader: /* glsl */ `
          #include <common>
          #include <logdepthbuf_pars_fragment>
          uniform vec3 uColor; uniform float uAlpha; varying vec3 vP; varying vec3 vN; varying float vT;
          void main() {
            #include <logdepthbuf_fragment>
            float edge = 1.0 - abs(dot(normalize(vN), normalize(vP)));
            gl_FragColor = vec4(uColor, uAlpha * (0.35 + 0.65 * edge * edge) * (1.0 - 0.5 * vT));
            #include <colorspace_fragment>
          }`,
      }));
      m.frustumCulled = false;
      m.renderOrder = ORDER.transparent;
      m.matrixAutoUpdate = false;
      this.meshes[key] = m;
      this.object.add(m);
    }
  }
  update(f: Frame): void {
    this.object.visible = f.options.shadows && f.view.mode === 'orbit' && f.options.enlarge === 1 && f.options.tilt === 1 && f.sunDist < 50;
    if (!this.object.visible) return;
    const moonD = dist(f.pos.get('moon')!, f.pos.get('earth')!);
    for (const id of ['moon', 'earth'] as const) {
      const show = this.caster === 'both' || this.caster === id;
      const cone = shadowCone(f.pos.get(id)!, kmToAu(BODY[id].radiusKm));
      const y = v3(cone.axis);
      const x = v3(norm(cross([0, 1, 0], cone.axis)));
      const z = new THREE.Vector3().crossVectors(x, y);
      for (const part of ['umbra', 'pen'] as const) {
        const m = this.meshes[`${id}-${part}`]!;
        m.visible = show;
        // Draw the Moon's umbra to its tip; everything else a bit past the other body.
        const L = part === 'umbra' ? Math.min(cone.umbraLength, moonD * 1.6) : moonD * (id === 'moon' ? 1.12 : 1.35);
        const at = part === 'umbra' ? cone.umbraAt : cone.penumbraAt;
        (m.material.uniforms.uR!.value as THREE.Vector2).set(at(0) * KM_PER_AU, at(L) * KM_PER_AU);
        m.matrix.makeBasis(x, y.clone().multiplyScalar(L * KM_PER_AU), z).setPosition(toRender(f.pos.get(id)!, f.eye));
        m.matrixWorldNeedsUpdate = true;
      }
    }
  }
}

/** Debris strung along the whole of comet Swift-Tuttle's orbit, not a cloud in one place. */
export class StreamLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  private readonly pts: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly line: THREE.LineLoop<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(quality: Quality) {
    const n = quality === 'low' ? 14000 : 40000;
    const r = rng(109);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const normal = cross(SWIFT_TUTTLE.P, SWIFT_TUTTLE.Q);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // Half the points near the Sun, where you look; density along the real stream is much more even in time.
      const E = i % 2 ? (r() * 2 - 1) * 0.75 : r() * 2 * Math.PI;
      const s = orbitStateE(SWIFT_TUTTLE, E);
      const out = norm(cross(s.v, normal));
      // A narrow core inside a broad halo: Earth takes about a month to cross the halo and a day for the core.
      const w = (r() < 0.55 ? 0.018 : 0.11) * Math.max(1, len(s.r) * 0.6);
      const p = add(s.r, add(scale(out, gauss() * w), scale(normal, gauss() * w)));
      pos.set(p, i * 3);
    }
    const vert = (size: string) => /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float uScale; varying float vD; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z / ${KM_PER_AU.toFixed(1)};
      gl_PointSize = ${size}; gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
      }`;
    const frag = (alpha: string) => /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uColor; varying float vD; void main() {
        #include <logdepthbuf_fragment>
        gl_FragColor = vec4(uColor, ${alpha});
        #include <colorspace_fragment>
      }`;
    const mat = (size: string, alpha: string, color: string) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uScale: { value: 1 }, uColor: { value: new THREE.Color(color) } }, vertexShader: vert(size), fragmentShader: frag(alpha),
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.pts = new THREE.Points(g, mat('uScale * clamp(2.2 / max(vD, 0.05), 1.3, 3.0)', '0.5 * smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0)', '#8fe6c4'));
    const lp: number[] = [];
    for (let i = 0; i < 1500; i++) lp.push(...orbitPointE(SWIFT_TUTTLE, ((i / 1500) * 2 - 1) ** 3 * Math.PI));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    this.line = new THREE.LineLoop(lg, mat('1.0', '0.55', '#8fe6c4'));
    for (const o of [this.pts, this.line]) {
      o.frustumCulled = false;
      o.renderOrder = ORDER.transparent;
      this.object.add(o);
    }
  }
  update(f: Frame): void {
    this.object.visible = this.visible && f.view.mode === 'orbit' && f.sunDist < 3000;
    if (!this.object.visible) return;
    toRender([0, 0, 0], f.eye, this.object.position);
    this.object.scale.setScalar(KM_PER_AU);
    this.pts.material.uniforms.uScale!.value = f.pixelRatio;
  }
}

export interface StarTarget { pos: Vec3; radiusKm: number; kelvin: number }
const starColor = (k: number) => new THREE.Color(...kelvinToRgb(k));

/** Other suns and their planets, drawn properly when you are close. */
export class SystemLayer implements Layer {
  readonly object = new THREE.Group();
  /** A catalogue star being visited, if any. */
  star: StarTarget | null = null;
  /** Catalogue stars to hide: centre in pc and radius. */
  hide: { pos: Vec3; r: number } = { pos: [0, 0, 0], r: 0 };
  /** Names and places of what is on show, for labels. */
  labels: { name: string; pos: Vec3; star: boolean }[] = [];
  private readonly suns;
  private readonly globes;
  private readonly dots = new DotCloud(10);
  constructor(quality: Quality) {
    this.suns = [0, 1].map(() => {
      const ball = makeStarBall(new THREE.Color('white'), quality);
      const glare = makeGlare(new THREE.Color('white'));
      this.object.add(ball, glare);
      return { ball, glare };
    });
    this.globes = Array.from({ length: 7 }, (_, i) => {
      const m = makeGlobe({ color: '#ffffff', seed: i * 5.1 + 2, air: [0.1, 0.12, 0.16] }, quality);
      this.object.add(m);
      return m;
    });
    this.object.add(this.dots.object);
  }
  update(f: Frame): void {
    this.labels = [];
    const sys = EXO_SYSTEMS.find((s) => dist(f.eye, exoOrigin(s)) < 20000);
    this.object.visible = !!sys || (this.star !== null && dist(f.eye, this.star.pos) < 0.02 * AU_PER_PC);
    this.hide = sys ? { pos: scale(exoOrigin(sys), 1 / AU_PER_PC), r: sys.id === 'proxima' ? 0.03 : 0.5 } : { pos: [0, 0, 0], r: 0 };
    if (!this.object.visible) return;
    const suns = sys
      ? sys.stars.map((s, i) => ({ pos: add(exoOrigin(sys), exoStarOffset(sys, i, f.ms)), radiusKm: s.radius * 695700, kelvin: s.kelvin, name: s.name, absMag: s.absMag }))
      : [{ ...this.star!, name: '', absMag: 0 }];
    this.suns.forEach(({ ball, glare }, i) => {
      const s = suns[i];
      ball.visible = glare.visible = !!s;
      if (!s) return;
      const p = toRender(s.pos, f.eye);
      const c = starColor(s.kelvin);
      ball.matrix.makeScale(s.radiusKm, s.radiusKm, s.radiusKm).setPosition(p);
      ball.matrixWorldNeedsUpdate = true;
      (ball.material.uniforms.uColor!.value as THREE.Color).copy(c).lerp(new THREE.Color('white'), 0.15);
      ball.material.uniforms.uTime!.value = f.t;
      const px = Math.asin(Math.min(1, s.radiusKm / p.length())) / f.radPerPx;
      const want = Math.max(px * 3.4, 40);
      glare.position.copy(p);
      glare.quaternion.copy(f.camera.quaternion);
      glare.scale.setScalar(want * f.radPerPx * p.length());
      glare.material.uniforms.uDisc!.value = Math.max(0.03, px / want);
      (glare.material.uniforms.uColor!.value as THREE.Color).copy(c).lerp(new THREE.Color('white'), 0.3);
      if (s.name) this.labels.push({ name: s.name, pos: s.pos, star: true });
    });
    const standing = f.site?.site.kind === 'exo';
    const main = suns[0]!;
    this.globes.forEach((g, i) => {
      const p = sys?.planets[i];
      g.visible = false;
      this.dots.set(i, new THREE.Vector3(0, 0, 1), 99, starColor(5000), 0, false);
      if (!p || !sys || (standing && i === sys.home)) return;
      const pos = add(exoOrigin(sys), exoPlanetOffset(sys, i, f.ms));
      const rp = toRender(pos, f.eye);
      const r = p.radius * 6371;
      const px = Math.asin(Math.min(1, r / rp.length())) / f.radPerPx;
      g.visible = px > 0.5;
      if (g.visible) {
        g.matrix.copy(spinMatrix(exoSpin(sys, f.ms))).scale(new THREE.Vector3(r, r, r)).setPosition(rp);
        g.matrixWorldNeedsUpdate = true;
        const u = g.material.uniforms;
        (u.uSun!.value as THREE.Vector3).copy(toRender(main.pos, f.eye));
        (u.uColor!.value as THREE.Color).set(p.color);
        const c = starColor(main.kelvin).lerp(new THREE.Color('white'), 0.35);
        (u.uLight!.value as THREE.Vector3).set(c.r, c.g, c.b);
      }
      const mag = reflectedMag(f.eye, pos, r, 0.3, main.pos, main.absMag);
      this.dots.set(i, rp, Math.max(mag, f.limitMag - 11), new THREE.Color(p.color), standing ? 0 : 0.8, px < 3);
      this.labels.push({ name: p.name.length < 3 ? `${sys.name.split(' ')[0]} ${p.name}` : p.name, pos, star: false });
    });
    this.dots.commit(f.limitMag, f.pixelRatio);
  }
}
