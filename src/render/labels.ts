import * as THREE from 'three';
import type { Vec3 } from '../core/vec';

export interface Label {
  key: string;
  text: string;
  /** Direction from the eye; need not be unit length. */
  dir: Vec3;
  kind: 'body' | 'star' | 'constellation' | 'compass' | 'place' | 'line' | 'deep';
  /** Higher wins when two would overlap. */
  priority: number;
  /** Pixels to push the text below the point. */
  offset?: number;
  onPick?: () => void;
}
interface Slot { el: HTMLElement; key: string; onPick?: () => void }

/** DOM labels over the canvas: crisp, clickable, and readable by tests. */
export class LabelLayer {
  private readonly slots: Slot[] = [];
  private readonly v = new THREE.Vector3();
  constructor(private readonly root: HTMLElement, private readonly max = 90) {}

  show(labels: Label[], camera: THREE.PerspectiveCamera, width: number, height: number, blocked: DOMRect[] = [], discs: { x: number; y: number; r: number }[] = []): void {
    const taken: [number, number, number, number][] = blocked.map((r) => [r.left, r.top, r.right, r.bottom]);
    const inv = camera.matrixWorldInverse;
    let n = 0;
    for (const l of [...labels].sort((a, b) => b.priority - a.priority)) {
      if (n >= this.max) break;
      const m = Math.hypot(...l.dir) || 1;
      this.v.set(l.dir[0] / m, l.dir[1] / m, l.dir[2] / m).transformDirection(inv);
      if (this.v.z > -0.02) continue;
      const k = 1 / (Math.tan((camera.fov * Math.PI) / 360) * -this.v.z);
      const x = width / 2 + (this.v.x * k * height) / 2 - (camera.projectionMatrix.elements[8]! * width) / 2;
      const y = height / 2 + (camera.projectionMatrix.elements[9]! * height) / 2 - (this.v.y * k * height) / 2 + (l.offset ?? 0);
      // Stars and figures behind a planet should not be named across its face.
      if ((l.kind === 'star' || l.kind === 'constellation') && discs.some((d) => Math.hypot(x - d.x, y - (l.offset ?? 0) - d.y) < d.r)) continue;
      if (x < -40 || x > width + 40 || y < 0 || y > height) continue;
      const w = l.text.length * (l.kind === 'constellation' ? 8 : 6.6) + 8;
      const box: [number, number, number, number] = [x - w / 2, y, x + w / 2, y + 17];
      if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
      taken.push(box);
      const s = this.slot(n++);
      if (s.key !== l.key) {
        s.key = l.key;
        s.el.textContent = l.text;
        s.el.className = `label label-${l.kind}`;
        s.el.dataset.key = l.key;
      } else if (s.el.textContent !== l.text) s.el.textContent = l.text;
      s.onPick = l.onPick;
      s.el.toggleAttribute('disabled', !l.onPick);
      s.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
      s.el.hidden = false;
    }
    for (let i = n; i < this.slots.length; i++) this.slots[i]!.el.hidden = true;
  }
  private slot(i: number): Slot {
    let s = this.slots[i];
    if (!s) {
      const el = document.createElement('button');
      // Not reachable by keyboard: they come and go as the sky moves. "Fly to" finds the same things.
      el.tabIndex = -1;
      el.addEventListener('mousedown', (e) => e.preventDefault());
      s = { el, key: '' };
      const slot = s;
      el.addEventListener('click', () => slot.onPick?.());
      this.root.append(el);
      this.slots.push(s);
    }
    return s;
  }
}
