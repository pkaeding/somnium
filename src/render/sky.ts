import * as THREE from 'three';
import type { BodyId } from '../data/bodies';
import { exoSystem } from '../core/view';
import { GAL_AXES_WORLD, raDecToWorld } from '../core/frames';
import { KM_PER_AU } from '../core/units';
import { cross, norm, perpendicular, type Vec3 } from '../core/vec';
import type { Frame, Layer } from './frame';
import { aimFullscreen, fullscreen, NOISE, ORDER, skyMaterial, toRender, v3 } from './util';

interface AirLook { zenith: Vec3; horizon: Vec3; dusk: Vec3; amount: number }
interface GroundLook { color: Vec3; rough: number }
const AIR: Partial<Record<BodyId, AirLook>> = {
  earth: { zenith: [0.1, 0.25, 0.62], horizon: [0.45, 0.62, 0.82], dusk: [1, 0.42, 0.14], amount: 1 },
  // Mars: butterscotch by day, blue around the setting Sun, because its dust scatters light forwards.
  mars: { zenith: [0.32, 0.2, 0.12], horizon: [0.62, 0.42, 0.27], dusk: [0.25, 0.42, 0.62], amount: 0.8 },
  venus: { zenith: [0.55, 0.36, 0.12], horizon: [0.7, 0.45, 0.16], dusk: [0.8, 0.4, 0.1], amount: 1 },
  titan: { zenith: [0.42, 0.24, 0.07], horizon: [0.5, 0.3, 0.1], dusk: [0.5, 0.25, 0.06], amount: 0.8 },
  pluto: { zenith: [0.004, 0.006, 0.012], horizon: [0.02, 0.035, 0.07], dusk: [0.06, 0.1, 0.2], amount: 0.5 },
};
const GROUND: Partial<Record<BodyId, GroundLook>> = {
  earth: { color: [0.05, 0.075, 0.045], rough: 0.05 }, moon: { color: [0.24, 0.235, 0.23], rough: 0.05 },
  mars: { color: [0.33, 0.15, 0.08], rough: 0.05 }, pluto: { color: [0.15, 0.12, 0.1], rough: 0.09 },
};
/** Air thick enough to hide stars by day. */
export const hasSky = (b: BodyId): boolean => (AIR[b]?.amount ?? 0) > 0.6;

/** Atmosphere glow in front of everything in the sky, then the ground in front of that. */
export class SurfaceLayer implements Layer {
  readonly object = new THREE.Group();
  /** Height of the hills on the horizon; 1 is the usual. */
  hills = 1;
  /** Standing at sea: dark water instead of land. */
  sea = false;
  private readonly air;
  private readonly ground;
  constructor() {
    this.air = fullscreen(/* glsl */ `
      precision highp float; varying vec3 vDir;
      uniform vec3 uUp, uSunDir, uZen, uHor, uDusk; uniform float uAmt, uDim;
      void main() {
        vec3 d = normalize(vDir); float h = dot(d, uUp), s = dot(uSunDir, uUp), c = dot(d, uSunDir);
        float day = smoothstep(-0.12, 0.3, s), hz = pow(1.0 - clamp(h, 0.0, 1.0), 4.0);
        vec3 col = mix(uZen, uHor, hz) * day;
        // Twilight: glow hugging the horizon under the Sun, a cooler wash opposite.
        float tw = smoothstep(-0.31, -0.04, s) * (1.0 - smoothstep(0.05, 0.4, s));
        col += uDusk * tw * pow(1.0 - clamp(abs(h), 0.0, 1.0), 9.0) * (0.16 + 0.84 * pow(0.5 + 0.5 * c, 5.0));
        col += uZen * tw * 0.12 * smoothstep(-0.2, 0.0, s);
        col += mix(uHor, vec3(1.0), 0.5) * day * 0.5 * pow(max(c, 0.0), 220.0);
        // A 360 degree sunset rings the horizon in totality.
        col = col * uDim + uDusk * (1.0 - uDim) * day * 0.5 * pow(1.0 - clamp(h, 0.0, 1.0), 12.0) * step(uDim, 0.12);
        gl_FragColor = vec4(col * uAmt, 1.0);
        #include <colorspace_fragment>
      }`, { uUp: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3() }, uZen: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uDusk: { value: new THREE.Vector3() }, uAmt: { value: 1 }, uDim: { value: 1 } });
    this.air.renderOrder = ORDER.air;
    this.ground = fullscreen(/* glsl */ `
      precision highp float; varying vec3 vDir;
      uniform vec3 uE, uN, uUp, uSunDir, uColor; uniform float uLight, uRough, uPx, uAlpha;
      ${NOISE}
      float ridge(float a, float k) { return fbm(vec3(cos(a) * k, sin(a) * k, k), 5); }
      void main() {
        vec3 d = normalize(vDir); vec3 q = vec3(dot(d, uE), dot(d, uUp), dot(d, uN));
        float az = atan(q.x, q.z);
        float far = (ridge(az, 5.0) - 0.42) * uRough * 1.3, near = (ridge(az, 2.2) - 0.55) * uRough * 1.1;
        float top = max(max(far, near), -0.004);
        float a = smoothstep(top + uPx, top - uPx, q.y); if (a <= 0.0) discard;
        // Project the flat ground so texture shrinks into the distance.
        float t = 1.0 / max(0.004, near - q.y + 0.02); vec2 g = q.xz * t;
        float n = fbm(vec3(g * 1.7, 3.0), 4) * 0.7 + fbm(vec3(g * 9.0, 8.0), 3) * 0.5;
        vec3 c = uColor * (0.45 + 0.9 * n);
        if (q.y > near) c = uColor * mix(0.55, 0.8, smoothstep(near, far, q.y));
        gl_FragColor = vec4(c * uLight, a * uAlpha);
        #include <colorspace_fragment>
      }`, {
      uE: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3() },
      uColor: { value: new THREE.Vector3() }, uLight: { value: 1 }, uRough: { value: 0.05 }, uPx: { value: 0.001 }, uAlpha: { value: 1 },
    }, { blending: THREE.NormalBlending });
    this.ground.renderOrder = ORDER.ground;
    this.object.add(this.air, this.ground);
  }
  update(f: Frame): void {
    const s = f.site;
    this.object.visible = s !== null;
    if (!s) return;
    let air: AirLook | undefined;
    let ground: GroundLook;
    if (s.site.kind === 'body') {
      air = AIR[s.site.body];
      ground = this.sea ? { color: [0.03, 0.055, 0.09], rough: 0 } : GROUND[s.site.body] ?? { color: [0.2, 0.18, 0.16], rough: 0.05 };
    } else {
      const c = exoSystem(s.site.system).sky;
      air = { zenith: [c[0] * 0.6, c[1] * 0.6, c[2] * 0.7], horizon: c, dusk: [c[0] * 1.6, c[1], c[2] * 0.7], amount: 1 };
      ground = { color: [0.16, 0.12, 0.1], rough: 0.09 };
    }
    const alt = Math.sin((s.sunAlt * Math.PI) / 180);
    const dim = 1 - 0.988 * THREE.MathUtils.smoothstep(s.covered, 0.93, 1);
    this.air.visible = !!air && f.options.atmosphere;
    const sunDir = s.sunDir;
    if (air) {
      const u = this.air.material.uniforms;
      (u.uUp!.value as THREE.Vector3).set(...s.state.up);
      (u.uSunDir!.value as THREE.Vector3).set(...sunDir);
      (u.uZen!.value as THREE.Vector3).set(...air.zenith);
      (u.uHor!.value as THREE.Vector3).set(...air.horizon);
      (u.uDusk!.value as THREE.Vector3).set(...air.dusk);
      u.uAmt!.value = air.amount * f.arrival;
      u.uDim!.value = dim;
      aimFullscreen(this.air.material, f.camera);
    }
    this.ground.visible = f.options.ground;
    const g = this.ground.material.uniforms;
    (g.uE!.value as THREE.Vector3).set(...s.state.east);
    (g.uN!.value as THREE.Vector3).set(...s.state.north);
    (g.uUp!.value as THREE.Vector3).set(...s.state.up);
    (g.uColor!.value as THREE.Vector3).set(...ground.color);
    g.uRough!.value = ground.rough * this.hills;
    g.uPx!.value = f.radPerPx;
    g.uAlpha!.value = f.arrival;
    g.uLight!.value = 0.07 + 1.6 * THREE.MathUtils.smoothstep(alt, -0.16, 0.45) * dim;
    aimFullscreen(this.ground.material, f.camera);
  }
}

/** Great circles on the sky and the ecliptic plane in space. */
export class GuideLayer implements Layer {
  readonly object = new THREE.Group();
  private readonly circles: Record<'ecliptic' | 'equator' | 'galactic', THREE.LineLoop<THREE.BufferGeometry, THREE.LineBasicMaterial>>;
  private readonly plane: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  constructor() {
    const circle = (pole: Vec3, color: string) => {
      const x = perpendicular(pole);
      const y = cross(pole, x);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 256; i++) {
        const a = (i / 256) * 2 * Math.PI;
        pts.push(v3(x).multiplyScalar(Math.cos(a)).addScaledVector(v3(y), Math.sin(a)));
      }
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }));
      l.frustumCulled = false;
      l.renderOrder = ORDER.skyLines;
      this.object.add(l);
      return l;
    };
    this.circles = {
      ecliptic: circle([0, 1, 0], '#f0c15a'), equator: circle(raDecToWorld(0, 90), '#69c2a0'), galactic: circle(GAL_AXES_WORLD[2], '#b58cf0'),
    };
    const g = new THREE.PlaneGeometry(2, 2);
    g.rotateX(-Math.PI / 2);
    this.plane = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false,
      uniforms: { uFar: { value: 1 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        varying vec2 vP; void main() { vP = position.xz * 50.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        varying vec2 vP; uniform float uFar;
        float ring(float r, float step) { float x = r / step; float w = fwidth(x); return (1.0 - smoothstep(0.0, 1.5 * w, abs(fract(x + 0.5) - 0.5))) * (1.0 - smoothstep(0.1, 0.45, w)); }
        void main() {
          #include <logdepthbuf_fragment>
          float r = length(vP); if (r > 50.0) discard;
          float g = max(ring(r, 10.0) * 0.5, ring(r, 1.0) * 0.28 * (1.0 - smoothstep(6.0, 14.0, r)));
          gl_FragColor = vec4(0.94, 0.76, 0.36, (0.045 + g * 0.5) * smoothstep(50.0, 30.0, r));
          #include <colorspace_fragment>
        }`,
    }));
    this.plane.frustumCulled = false;
    this.plane.renderOrder = ORDER.plane;
    this.object.add(this.plane);
  }
  update(f: Frame): void {
    this.circles.ecliptic.visible = f.options.eclipticLine;
    this.circles.equator.visible = f.options.equatorLine;
    this.circles.galactic.visible = f.options.galacticLine;
    this.plane.visible = f.options.eclipticPlane && f.view.mode === 'orbit' && f.sunDist < 3000;
    if (this.plane.visible) {
      toRender([0, 0, 0], f.eye, this.plane.position);
      this.plane.scale.setScalar(50 * KM_PER_AU);
    }
  }
}

interface Streak { dir: Vec3; along: Vec3; length: number; age: number; life: number; bright: number }
/** Meteors seen from the ground. All paths lead back to the radiant: that is perspective, not a point of origin. */
export class MeteorLayer implements Layer {
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  radiant: Vec3 = [0, 1, 0];
  /** Meteors per second of real time to show. */
  rate = 0;
  count = 0;
  private readonly live: Streak[] = [];
  private static readonly MAX = 60;
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MeteorLayer.MAX * 6 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(MeteorLayer.MAX * 6 * 2), 2).setUsage(THREE.DynamicDrawUsage));
    this.object = new THREE.Mesh(g, skyMaterial({
      side: THREE.DoubleSide,
      vertexShader: `attribute vec2 a; varying vec2 vA; void main() { vA = a; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
      fragmentShader: `varying vec2 vA; void main() { float w = 1.0 - abs(vA.y); gl_FragColor = vec4(mix(vec3(0.5, 0.95, 0.8), vec3(1.0), w), vA.x * w * w); }`,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = ORDER.dots;
  }
  private spawn(): void {
    const R = v3(this.radiant);
    const side = v3(perpendicular(this.radiant)).applyAxisAngle(R, Math.random() * 2 * Math.PI);
    const off = Math.acos(1 - Math.random() * 0.75); // even over the sky near the radiant
    const dir = R.clone().multiplyScalar(Math.cos(off)).addScaledVector(side, Math.sin(off));
    const along = side.multiplyScalar(Math.cos(off)).addScaledVector(R, -Math.sin(off));
    // Head-on meteors near the radiant are foreshortened to dots; far ones leave long trails.
    const length = 0.35 * Math.sin(off) * (0.5 + Math.random());
    this.live.push({ dir: dir.toArray(), along: along.toArray(), length, age: 0, life: 0.45 + 0.5 * Math.random(), bright: 0.25 + 0.75 * Math.random() ** 2 });
    this.count++;
  }
  update(f: Frame): void {
    this.object.visible = f.options.meteors && f.site !== null;
    if (!this.object.visible) return;
    const up = f.site!.state.up;
    const height = Math.max(0, this.radiant[0] * up[0] + this.radiant[1] * up[1] + this.radiant[2] * up[2]);
    if (Math.random() < this.rate * height * f.dt && this.live.length < MeteorLayer.MAX) this.spawn();
    const pos = this.object.geometry.getAttribute('position') as THREE.BufferAttribute;
    const a = this.object.geometry.getAttribute('a') as THREE.BufferAttribute;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i]!;
      s.age += f.dt;
      if (s.age > s.life + 0.4) this.live.splice(i, 1);
    }
    const night = THREE.MathUtils.smoothstep(f.limitMag, 0, 5);
    this.live.forEach((s, i) => {
      const head = Math.min(1, s.age / s.life);
      const tail = Math.max(0, head - 0.55);
      const fade = s.bright * night * (s.age > s.life ? 1 - (s.age - s.life) / 0.4 : 1);
      const w = v3(norm(cross(s.dir, s.along))).multiplyScalar(f.radPerPx * 1.8 * f.pixelRatio);
      const at = (k: number) => v3(s.dir).addScaledVector(v3(s.along), k * s.length);
      const [H, T] = [at(head), at(tail)];
      const put = (k: number, p: THREE.Vector3, side: number, al: number) => {
        pos.setXYZ(i * 6 + k, p.x + w.x * side, p.y + w.y * side, p.z + w.z * side);
        a.setXY(i * 6 + k, al, side);
      };
      put(0, H, 1, fade); put(1, H, -1, fade); put(2, T, 1, 0);
      put(3, H, -1, fade); put(4, T, -1, 0); put(5, T, 1, 0);
    });
    this.object.geometry.setDrawRange(0, this.live.length * 6);
    pos.needsUpdate = true;
    a.needsUpdate = true;
  }
}
