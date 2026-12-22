import { fitCanvas } from './canvas';

export interface Disc { x: number; y: number; r: number; color: string; fill: string; name?: string }
/** A patch of sky, y up, in any unit. `span` is how much of it fits across the smaller side. */
export interface Patch { span: number; discs: readonly Disc[]; dots?: readonly { x: number; y: number; r: number }[]; paths?: readonly { pts: readonly (readonly [number, number])[]; color: string }[] }
/** Two sights of the same thing laid over each other. */
export function drawPatch(canvas: HTMLCanvasElement, p: Patch): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got, k = Math.min(w, h) / p.span, X = (x: number) => w / 2 + x * k, Y = (y: number) => h / 2 - y * k;
  g.fillStyle = '#e8ecff';
  for (const d of p.dots ?? []) { g.globalAlpha = 0.85; g.beginPath(); g.arc(X(d.x), Y(d.y), d.r, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (const d of p.discs) { g.fillStyle = d.fill; g.strokeStyle = d.color; g.lineWidth = 1.5; g.beginPath(); g.arc(X(d.x), Y(d.y), Math.max(1.5, d.r * k), 0, 7); g.fill(); g.stroke(); }
  for (const l of p.paths ?? []) { g.strokeStyle = l.color; g.lineWidth = 1.5; g.beginPath(); l.pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); }
  g.textAlign = 'center';
  for (const d of p.discs) if (d.name) { g.fillStyle = d.color; const half = g.measureText(d.name).width / 2; g.fillText(d.name, Math.max(half + 4, Math.min(w - half - 4, X(d.x))), Math.min(h - 8, Y(d.y) + d.r * k + 12)); }
}
