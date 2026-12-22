import { fitCanvas } from './canvas';

export interface Row { name: string; color: string; value(t: number): number | null; say(v: number): string; low?: string; high?: string; /** Fixed ends for the scale. Without them the curve fills its strip. */ range?: [number, number] }
export interface Record_ {
  rows: Row[];
  /** Years or thousands of years ago, oldest first. */
  from: number; to: number; cursor: number;
  ticks: number[]; tick(t: number): string;
  bands?: { from: number; to: number; name: string }[];
}
/** Several measurements over the same stretch of time, one under another, with a marker at the time on show. */
export function drawRecord(canvas: HTMLCanvasElement, r: Record_): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got;
  const [x0, x1, foot] = [10, w - 10, h - 20];
  const X = (t: number) => x0 + ((t - r.from) / (r.to - r.from)) * (x1 - x0);
  const T = (x: number) => r.from + ((x - x0) / (x1 - x0)) * (r.to - r.from);
  const each = foot / r.rows.length;
  for (const b of r.bands ?? []) {
    g.fillStyle = 'rgba(130,170,230,0.18)';
    g.fillRect(X(b.from), 0, X(b.to) - X(b.from), foot);
    g.fillStyle = '#a9c4ee'; g.textAlign = 'center'; g.fillText(b.name, (X(b.from) + X(b.to)) / 2, 32);
  }
  g.textAlign = 'center'; g.fillStyle = '#b9b3a6'; g.strokeStyle = 'rgba(236,230,216,0.14)'; g.lineWidth = 1;
  for (const t of r.ticks) {
    g.beginPath(); g.moveTo(X(t), 0); g.lineTo(X(t), foot); g.stroke();
    const s = r.tick(t), half = g.measureText(s).width / 2;
    g.fillText(s, Math.max(half, Math.min(w - half, X(t))), h - 8);
  }
  r.rows.forEach((row, k) => {
    const [top, bottom] = [k * each + 22, (k + 1) * each - 6];
    const v: (number | null)[] = [];
    for (let x = x0; x <= x1; x++) v.push(row.value(T(x)));
    const real = v.filter((q): q is number => q !== null);
    const [lo, hi] = row.range ?? [Math.min(...real), Math.max(...real)];
    const Y = (q: number) => bottom + ((q - lo) / (hi - lo || 1)) * (top - bottom);
    if (row.range && lo < 0 && hi > 0) { g.strokeStyle = 'rgba(236,230,216,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke(); }
    g.strokeStyle = row.color; g.lineWidth = 1.6; g.beginPath();
    let pen = false;
    v.forEach((q, i) => { if (q === null) { pen = false; return; } if (pen) g.lineTo(x0 + i, Y(q)); else g.moveTo(x0 + i, Y(q)); pen = true; });
    g.stroke();
    const here = row.value(r.cursor);
    if (here !== null) { g.fillStyle = row.color; g.beginPath(); g.arc(X(r.cursor), Y(here), 3.5, 0, 7); g.fill(); }
    g.fillStyle = row.color; g.textAlign = 'left'; g.fillText(row.name, x0, k * each + 9);
    if (here !== null) { g.textAlign = 'right'; g.fillText(row.say(here), x1, k * each + 9); }
  });
  g.strokeStyle = '#f0c15a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(r.cursor), 0); g.lineTo(X(r.cursor), foot); g.stroke();
}
