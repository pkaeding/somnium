import * as THREE from 'three';
import { auroraAxes, auroraEdge, bendTable, midnightAngle } from '../core/aurora';
import { dot, norm, scale } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Frame, Layer, Quality } from './frame';
import { NOISE, ORDER, toRender, v3 } from './util';

const SEGMENTS: Record<Quality, number> = { low: 3000, medium: 5000, high: 8000 };
const BANDS = 5;

/** Curtains of light standing on the ring round each magnetic pole, at their real heights (95 to 330 km). */
export class AuroraLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  kp = 3;
  /** Muted, as eyes see it, rather than as a camera does. */
  eyes = false;
  private rings: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];
  constructor(private readonly quality: Quality) {}

  private build(): void {
    const n = SEGMENTS[this.quality];
    const at: number[] = [];
    const index: number[] = [];
    // The last band lies flat: the soft glow between the curtains.
    for (let b = 0; b <= BANDS; b++) for (let i = 0; i <= n; i++) {
      const phi = (i / n) * 2 * Math.PI - Math.PI;
      const k = at.length / 3;
      at.push(phi, 0, b, phi, 1, b);
      if (i < n) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    g.setIndex(index);
    const material = () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uEdge: { value: 60 }, uTime: { value: 0 }, uSeed: { value: 0 }, uSun: { value: new THREE.Vector3() }, uGain: { value: 1 }, uKp: { value: 3 }, uEyes: { value: 0 }, uBend: { value: new Float32Array(24) }, uMidnight: { value: 0 }, uUp: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        uniform float uEdge, uTime, uSeed, uKp, uBend[24], uMidnight; uniform vec3 uSun;
        varying float vArc, vHeight, vGlow, vBand, vAcross; varying vec3 vFrom;
        ${NOISE}
        void main() {
          float phi = position.x, band = position.z;
          vec2 c = vec2(cos(phi), sin(phi));
          // Distance along the ring in km, and the same as a smooth closed loop for the broad bends.
          float arc = phi * 2700.0;
          float broad = vnoise(vec3(c * 7.0 + band * 3.1 + uSeed, uTime * 0.012)) - 0.5;
          float curl = vnoise(vec3(arc / 130.0 + uSeed, band * 5.7, uTime * 0.03)) - 0.5;
          float fold = vnoise(vec3(arc / 32.0 - uSeed, band * 9.1, uTime * 0.08)) - 0.5;
          // The ring sits nearer the equator on the night side.
          // It also leans to one side, because Earth is not a perfect bar magnet.
          float at = mod((phi + uMidnight) / 0.2617994, 24.0);
          float bend = mix(uBend[int(at)], uBend[int(mod(at + 1.0, 24.0))], fract(at));
          float lat = uEdge + bend + 5.0 * (1.0 - c.x) + band * (1.1 + 0.16 * uKp) + broad * 2.2 + curl * 0.75 + fold * 0.22;
          float h = mix(94.0, 330.0, position.y);
          vAcross = position.y;
          if (band > 4.5) {
            lat = uEdge + bend + 5.0 * (1.0 - c.x) + broad + mix(-1.0, 5.0 * (1.1 + 0.16 * uKp) + 0.5, position.y);
            h = 112.0;
          }
          float a = radians(lat);
          vec3 dir = vec3(cos(a) * c, sin(a));
          vArc = arc; vHeight = h; vBand = band;
          float patches = vnoise(vec3(c * 5.0 + band * 7.3 - uSeed, uTime * 0.02 + 9.0));
          float night = smoothstep(0.12, -0.15, dot(dir, uSun));
          vGlow = (0.12 + 0.88 * smoothstep(0.28, 0.66, patches + 0.03 * uKp)) * mix(0.25, 1.0, smoothstep(-0.6, 0.7, c.x)) * mix(0.05, 1.0, night);
          vec4 world = modelMatrix * vec4(dir * (${BODY.earth.radiusKm.toFixed(1)} + h), 1.0);
          vFrom = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform float uTime, uGain, uKp, uEyes; uniform vec3 uUp;
        varying float vArc, vHeight, vGlow, vBand, vAcross; varying vec3 vFrom;
        ${NOISE}
        void main() {
          #include <logdepthbuf_fragment>
          // Nothing below the horizon of someone standing on the ground.
          float seen = dot(uUp, uUp) > 0.0 ? smoothstep(0.0, 0.05, dot(normalize(vFrom), uUp)) : 1.0;
          if (seen <= 0.0) discard;
          // Rays: fine upright streaks that shimmer along the curtain.
          float fine = vnoise(vec3(vArc / 3.2, vBand * 13.0, uTime * 0.5));
          float coarse = vnoise(vec3(vArc / 17.0 + uTime * 0.12, vBand * 4.0, uTime * 0.15));
          float ray = 0.25 + 1.1 * coarse * (0.45 + 0.9 * fine);
          float foot = 98.0 + 9.0 * vnoise(vec3(vArc / 40.0, 3.0, uTime * 0.05));
          float h = vHeight - foot;
          float tall = 26.0 + 46.0 * coarse * (0.6 + 0.8 * fine);
          vec3 c = vec3(0.10, 1.0, 0.38) * smoothstep(0.0, 9.0, h) * exp(-max(h - 9.0, 0.0) / tall);
          // Red oxygen light, high up and faint; stronger in storms.
          c += vec3(1.0, 0.10, 0.16) * smoothstep(60.0, 130.0, h) * exp(-max(h - 130.0, 0.0) / 60.0) * (0.10 + 0.045 * uKp);
          // Nitrogen's pink and violet along the lower edge when it is lively.
          c += vec3(0.75, 0.18, 0.8) * exp(-pow((h - 3.0) / 5.0, 2.0)) * smoothstep(2.0, 7.0, uKp) * 0.7;
          c *= smoothstep(330.0, 270.0, vHeight);
          if (vBand > 4.5) {
            ray = 1.0;
            c = mix(vec3(0.10, 1.0, 0.38), vec3(0.8, 0.45, 0.35), 0.05 * uKp) * 0.13 * sin(3.14159 * vAcross) * (0.6 + 0.8 * coarse);
          }
          float grey = dot(c, vec3(0.3, 0.6, 0.1));
          c = mix(c, vec3(0.75, 1.0, 0.82) * grey * 0.6, uEyes * 0.75);
          gl_FragColor = vec4(c * ray, vGlow * uGain * seen);
          #include <colorspace_fragment>
        }`,
    });
    this.rings = [0, 1].map((i) => {
      const m = new THREE.Mesh(g, material());
      m.material.uniforms.uSeed!.value = i * 21.7;
      m.frustumCulled = false;
      m.matrixAutoUpdate = false;
      m.renderOrder = ORDER.glow;
      this.object.add(m);
      return m;
    });
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    if (!this.rings.length) this.build();
    const earth = f.pos.get('earth')!;
    const toSun = norm(scale(earth, -1));
    const dark = f.site ? 1 - THREE.MathUtils.smoothstep(f.site.sunAlt, -13, -5) : 1;
    this.rings.forEach((m, i) => {
      const axes = auroraAxes(f.spin.get('earth')!, toSun, i === 1);
      m.matrix.makeBasis(...(axes.map(v3) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])).setPosition(toRender(earth, f.eye));
      m.matrixWorldNeedsUpdate = true;
      const u = m.material.uniforms;
      (u.uUp!.value as THREE.Vector3).set(...(f.site?.state.up ?? [0, 0, 0]));
      u.uEdge!.value = auroraEdge(this.kp);
      u.uKp!.value = this.kp;
      u.uTime!.value = f.t;
      u.uEyes!.value = this.eyes ? 1 : 0;
      (u.uSun!.value as THREE.Vector3).set(...(axes.map((a) => dot(a, toSun)) as [number, number, number]));
      u.uGain!.value = (0.42 + 0.05 * this.kp) * dark * (f.view.mode === 'orbit' ? 1.9 : 1);
      (u.uBend!.value as Float32Array).set(bendTable(i === 1));
      u.uMidnight!.value = midnightAngle(f.spin.get('earth')!, toSun, i === 1);
      m.visible = dark > 0.01;
    });
  }
}
