import * as THREE from 'three';
import { impactAt, unpackImpact, type Impact } from '../core/origin';
import { norm, sub } from '../core/vec';
import { BODY } from '../data/bodies';
import type { Frame, Layer } from './frame';
import { ORDER, toRender } from './util';

export type ImpactColour = 'heat' | 'source';

/** The collision that made the Moon, played back from our own simulation. Each ball is one lump of it. */
export class ImpactLayer implements Layer {
  readonly object = new THREE.Group();
  settled = true;
  visible = false;
  hour = 0;
  colour: ImpactColour = 'heat';
  run: Impact | null = null;
  private loading = false;
  private drawn = NaN;
  private balls: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null;
  get hours(): number { return this.run ? this.run.hours[this.run.hours.length - 1]! : 24; }

  async load(): Promise<void> {
    if (this.run || this.loading) return;
    this.loading = true;
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}data/impact.bin`);
      if (!r.ok) throw new Error(`Could not load the collision (${r.status})`);
      this.run = unpackImpact(await r.arrayBuffer());
      this.build(this.run);
    } finally { this.loading = false; }
  }
  private build(run: Impact): void {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(run.count * 3), 3));
    g.setAttribute('heat', new THREE.BufferAttribute(new Float32Array(run.count), 1));
    g.setAttribute('kind', new THREE.BufferAttribute(Float32Array.from(run.kind), 1));
    this.balls = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uFrom: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uSource: { value: 0 }, uPx: { value: 1 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_vertex>
        attribute float heat, kind; uniform vec3 uFrom; uniform float uPx, uScale; varying float vHeat, vKind, vSeed;
        void main() {
          vec4 p = viewMatrix * vec4(position * ${BODY.earth.radiusKm.toFixed(1)} + uFrom, 1.0);
          vHeat = heat; vKind = kind; vSeed = fract(sin(dot(vec2(float(gl_VertexID), 3.7), vec2(12.9898, 78.233))) * 43758.5);
          // Lumps in the crowd overlap into a surface; loose ones are drawn a little smaller.
          float r = length(position) < 1.35 ? 430.0 : 250.0;
          gl_PointSize = max(1.5, 2.0 * r / (length(p.xyz) * uPx)) * uScale;
          gl_Position = projectionMatrix * p;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <logdepthbuf_pars_fragment>
        uniform vec3 uSun; uniform float uSource; varying float vHeat, vKind, vSeed;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;
          #include <logdepthbuf_fragment>
          vec3 n = vec3(q.x, -q.y, sqrt(1.0 - r2));
          float light = 0.10 + 0.90 * max(0.0, dot(n, uSun));
          bool iron = mod(vKind, 2.0) > 0.5, theia = vKind > 1.5;
          vec3 rock = iron ? vec3(0.42, 0.43, 0.47) : vec3(0.30, 0.25, 0.22);
          // Dull red, orange, yellow, then white, by heat content.
          float t = clamp((vHeat - 0.10) / 0.62, 0.0, 1.0);
          vec3 glow = mix(vec3(0.55, 0.05, 0.01), vec3(1.0, 0.42, 0.08), smoothstep(0.0, 0.4, t));
          glow = mix(glow, vec3(1.0, 0.86, 0.52), smoothstep(0.35, 0.8, t)); glow = mix(glow, vec3(1.0, 0.98, 0.94), smoothstep(0.8, 1.0, t));
          vec3 hot = rock * light * (1.0 - t) + glow * smoothstep(0.0, 0.25, t) * (0.55 + 0.45 * n.z);
          vec3 who = (theia ? (iron ? vec3(0.62, 0.36, 0.16) : vec3(1.0, 0.70, 0.28)) : (iron ? vec3(0.30, 0.38, 0.55) : vec3(0.36, 0.60, 0.95))) * (0.35 + 0.65 * light) * (0.6 + 0.4 * n.z);
          gl_FragColor = vec4(mix(hot, who, uSource) * (0.88 + 0.24 * vSeed), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.balls.frustumCulled = false;
    this.balls.renderOrder = ORDER.bodies;
    this.object.add(this.balls);
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    this.settled = !this.visible || !!this.run;
    if (!this.visible || !this.run || !this.balls) return;
    const g = this.balls.geometry;
    if (this.drawn !== this.hour) {
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      const h = g.getAttribute('heat') as THREE.BufferAttribute;
      impactAt(this.run, this.hour, p.array as Float32Array, h.array as Float32Array);
      p.needsUpdate = h.needsUpdate = true;
      this.drawn = this.hour;
    }
    const u = this.balls.material.uniforms;
    const earth = f.pos.get('earth')!;
    toRender(earth, f.eye, u.uFrom!.value as THREE.Vector3);
    (u.uSun!.value as THREE.Vector3).set(...norm(sub(f.pos.get('sun')!, earth))).transformDirection(f.camera.matrixWorldInverse);
    u.uSource!.value = this.colour === 'source' ? 1 : 0;
    u.uPx!.value = f.radPerPx;
    u.uScale!.value = f.pixelRatio;
  }
}
