import * as THREE from 'three';
import { AU_PER_PC, KM_PER_AU } from '../core/units';
import { galToWorld } from '../core/frames';
import { BLASTS, BUBBLE, bubbleRadius, familyAt, fromSun } from '../core/stardust';
import { scale, type Vec3 } from '../core/vec';
import { FAMILIES } from '../data/bubble';
import type { Frame, Layer } from './frame';
import { NOISE, ORDER, skyMaterial, toRender } from './util';

const N = FAMILIES.length + BLASTS.length + 1;
/** Galactic parsecs, as things stood `ago`, to the world with the Sun at its middle. */
export const placeAt = (p: Vec3, ago: number): Vec3 => scale(galToWorld(fromSun(p, ago)), AU_PER_PC);

/** The thin shell of gas swept up by exploding stars, the families of stars born on it, and the explosions. */
export class BubbleLayer implements Layer {
  readonly object = new THREE.Group();
  visible = false;
  /** Millions of years ago. */
  ago = 0;
  private built: { shell: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; dots: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> } | null = null;

  private build() {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), skyMaterial({
      side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN, vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN, vP; ${NOISE}
        void main() {
          vec3 n = normalize(vN);
          float e = 1.0 - abs(dot(n, normalize(vP))), c = smoothstep(0.38, 0.72, fbm(n * 4.0, 4));
          gl_FragColor = vec4(mix(vec3(0.42, 0.40, 0.85), vec3(0.72, 0.52, 0.80), c), 0.02 + 0.10 * c + 0.34 * pow(e, 3.5));
        }`,
    }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('look', new THREE.BufferAttribute(new Float32Array(N * 4), 4));
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(N), 1));
    const dots = new THREE.Points(g, skyMaterial({
      uniforms: { uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec4 look; attribute float size; uniform float uScale; varying vec4 vC;
        void main() { vC = look; gl_PointSize = size * uScale; gl_Position = look.a > 0.0 ? projectionMatrix * vec4(mat3(viewMatrix) * normalize(position), 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec4 vC;
        void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), exp(-r * r * 30.0)), vC.a * (exp(-r * r * 22.0) + 0.35 * exp(-r * r * 4.0)) * (1.0 - r)); }`,
    }));
    for (const o of [shell, dots]) { o.frustumCulled = false; o.renderOrder = ORDER.skyLines; this.object.add(o); }
    return { shell, dots };
  }
  update(f: Frame): void {
    this.object.visible = this.visible;
    if (!this.visible) return;
    const { shell, dots } = (this.built ??= this.build());
    const r = bubbleRadius(this.ago);
    shell.visible = r > 0;
    toRender(placeAt(BUBBLE.centre, this.ago), f.eye, shell.position);
    shell.scale.setScalar(Math.max(1e-6, r) * AU_PER_PC * KM_PER_AU);
    const [pos, look, size] = ['position', 'look', 'size'].map((k) => dots.geometry.getAttribute(k) as THREE.BufferAttribute) as [THREE.BufferAttribute, THREE.BufferAttribute, THREE.BufferAttribute];
    let i = 0;
    const p = new THREE.Vector3();
    const dot = (at: Vec3 | null, color: Vec3, alpha: number, px: number) => {
      if (at) toRender(at, f.eye, p).normalize();
      pos.setXYZ(i, p.x, p.y, p.z);
      look.setXYZW(i, ...color, at ? alpha : 0);
      size.setX(i++, px);
    };
    FAMILIES.forEach((_, k) => { const at = familyAt(k, this.ago); dot(at && placeAt(at, this.ago), k < 2 ? [1, 0.62, 0.38] : [0.5, 0.78, 1], 0.95, k < 2 ? 34 : 22); });
    for (const b of BLASTS) {
      const age = b.ago - this.ago;
      dot(age >= 0 && age < 0.5 ? placeAt(b.pos, this.ago) : null, [1, 0.9, 0.7], (1 - age / 0.5) ** 2, 90 + age * 160);
    }
    dot([0, 0, 0], [1, 0.86, 0.35], 1, 30);
    pos.needsUpdate = look.needsUpdate = size.needsUpdate = true;
    dots.material.uniforms.uScale!.value = f.pixelRatio;
  }
}
