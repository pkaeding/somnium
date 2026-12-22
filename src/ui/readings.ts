import { fitCanvas } from './canvas';

export interface Readings {
  from: number; to: number; low: number; high: number;
  points: readonly (readonly [number, number])[];
  /** Half the length of each point's error bar. */ error: number;
  curve(x: number): number; cursor: number;
  ticks: number[]; tick(x: number): string; top: string; bottom: string;
}
/** Measurements with their scatter, and the true curve hiding in them. */
export function drawReadings(canvas: HTMLCanvasElement, r: Readings): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got, [x0, x1, y0, y1] = [10, w - 10, 20, h - 34];
  const X = (x: number) => x0 + ((x - r.from) / (r.to - r.from)) * (x1 - x0), Y = (y: number) => y1 - ((y - r.low) / (r.high - r.low)) * (y1 - y0);
  g.strokeStyle = 'rgba(236,230,216,0.14)'; g.lineWidth = 1; g.fillStyle = '#b9b3a6'; g.textAlign = 'center';
  for (const t of r.ticks) { g.beginPath(); g.moveTo(X(t), y0); g.lineTo(X(t), y1 + 6); g.stroke(); const s = r.tick(t), half = g.measureText(s).width / 2; g.fillText(s, Math.max(half, Math.min(w - half, X(t))), h - 8); }
  g.textAlign = 'left'; g.fillText(r.top, x0, 9); g.fillText(r.bottom, x0, h - 22);
  g.save(); g.beginPath(); g.rect(0, y0 - 6, w, y1 - y0 + 12); g.clip();
  g.strokeStyle = 'rgba(143,199,255,0.45)'; g.fillStyle = '#8fc7ff';
  for (const [x, y] of r.points) { g.beginPath(); g.moveTo(X(x), Y(y - r.error)); g.lineTo(X(x), Y(y + r.error)); g.stroke(); g.beginPath(); g.arc(X(x), Y(y), 2, 0, 7); g.fill(); }
  g.strokeStyle = '#f0c15a'; g.lineWidth = 1.8; g.beginPath();
  for (let x = x0; x <= x1; x++) { const y = Y(r.curve(r.from + ((x - x0) / (x1 - x0)) * (r.to - r.from))); if (x === x0) g.moveTo(x, y); else g.lineTo(x, y); }
  g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(r.cursor), Y(r.curve(r.cursor)), 4, 0, 7); g.fill();
  g.restore();
}
