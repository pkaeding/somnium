import * as THREE from 'three';
import { apophisAt, crosses, rockAt, rockOrbits, type Rocks } from '../core/asteroids';
import type { Orbit } from '../core/kepler';
import { kmToAu } from '../core/units';
import { add, scale, type Vec3 } from '../core/vec';
import { DotCloud } from './bodies';
import type { Frame, Layer } from './frame';
import { toRender } from './util';

const CROSSER = new THREE.Color('#ff9a5a');
const NEAR = new THREE.Color('#8fb2ff');
const APOPHIS = new THREE.Color('#ffd27a');
/** The large asteroids that come near Earth, each on its own orbit. Dots are far bigger than life. */
export class AsteroidLayer implements Layer {
  readonly object = new THREE.Group();
  settled = true;
  /** `swarm` shows all of them; `apophis` shows only that one, passing Earth. */
  show: 'none' | 'swarm' | 'apophis' = 'none';
  data: Rocks | null = null;
  private loading: Promise<void> | null = null;
  private orbits: Orbit[] = [];
  private kinds: boolean[] = [];
  private dots: DotCloud | null = null;

  get crossers(): number { return this.kinds.filter(Boolean).length; }
  get count(): number { return this.orbits.length; }
  load(): Promise<void> {
    return (this.loading ??= fetch(`${import.meta.env.BASE_URL}data/asteroids.json`).then(async (r) => {
      if (!r.ok) throw new Error(`Could not load the asteroids (${r.status})`);
      this.data = (await r.json()) as Rocks;
      this.orbits = rockOrbits(this.data);
      this.kinds = this.orbits.map(crosses);
      this.dots = new DotCloud(this.orbits.length + 1);
      this.object.add(this.dots.object);
    }).catch((e: Error) => { this.loading = null; throw e; }));
  }
  /** Apophis in the world, AU, while its path is known. */
  apophis(f: Frame): Vec3 | null {
    const p = this.data && apophisAt(this.data, f.ms);
    return p ? add(f.pos.get('earth')!, scale(p, kmToAu(1))) : null;
  }
  update(f: Frame): void {
    this.object.visible = this.show !== 'none';
    this.settled = this.show === 'none' || !!this.dots;
    if (this.show === 'none' || !this.dots) return;
    const swarm = this.show === 'swarm', off = new THREE.Vector3();
    this.orbits.forEach((o, i) => this.dots!.set(i, swarm ? toRender(rockAt(o, f.ms), f.eye) : off, 99, this.kinds[i] ? CROSSER : NEAR, this.kinds[i] ? 0.8 : 0.6, swarm));
    const p = swarm ? null : this.apophis(f);
    this.dots.set(this.orbits.length, p ? toRender(p, f.eye) : off, 99, APOPHIS, 1.8, !!p);
    this.dots.commit(f.limitMag, f.pixelRatio);
  }
}
