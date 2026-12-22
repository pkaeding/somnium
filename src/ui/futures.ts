import { fitCanvas } from './canvas';

export interface Track { /** Evenly spaced from the first moment to the last. */ gap: readonly number[]; crash: boolean }
/** The distance between two galaxies over time, for many possible futures at once, with one picked out. */
export function drawFutures(canvas: HTMLCanvasElement, tracks: readonly Track[], pick: { gap: readonly number[]; at: number }, o: { span: number; top: number; yTicks: [number, string][]; xTicks: [number, string][]; hit: string; miss: string }): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got;
  const [x0, x1, y0, y1] = [10, w - 10, h - 20, 8];
  const X = (u: number) => x0 + u * (x1 - x0), Y = (d: number) => y0 + (Math.min(d, o.top) / o.top) * (y1 - y0);
  g.lineWidth = 1; g.strokeStyle = 'rgba(236,230,216,0.14)'; g.fillStyle = '#b9b3a6';
  for (const [d, name] of o.yTicks) { g.beginPath(); g.moveTo(x0, Y(d)); g.lineTo(x1, Y(d)); g.stroke(); g.textAlign = 'left'; g.fillText(name, x0 + 2, Y(d) - 8); }
  for (const [t, name] of o.xTicks) { const half = g.measureText(name).width / 2; g.textAlign = 'center'; g.fillText(name, Math.max(half, Math.min(w - half, X(t / o.span))), h - 8); }
  const line = (gap: readonly number[]) => { g.beginPath(); gap.forEach((d, i) => { const x = X(i / (gap.length - 1)); if (i) g.lineTo(x, Y(d)); else g.moveTo(x, Y(d)); }); g.stroke(); };
  g.globalAlpha = 0.3;
  for (const t of tracks) { g.strokeStyle = t.crash ? o.hit : o.miss; line(t.gap); }
  g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 2; line(pick.gap);
  const n = pick.gap.length - 1, u = (pick.at / o.span) * n, i = Math.min(n - 1, Math.floor(u));
  g.fillStyle = '#f0c15a'; g.beginPath(); g.arc(X(pick.at / o.span), Y(pick.gap[i]! + (pick.gap[i + 1]! - pick.gap[i]!) * (u - i)), 4.5, 0, 7); g.fill();
}
