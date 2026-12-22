import { medianRate } from '../core/expansion';
import { SUPERNOVAE } from '../data/supernovae';
import { fitCanvas } from './canvas';

/** Farther away, faster away: one dot for each exploding star. */
export function drawHubble(canvas: HTMLCanvasElement): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got;
  const [x0, x1, y0, y1] = [58, w - 12, h - 36, 8];
  const [D, V] = [1000, 24000];
  const X = (d: number) => x0 + (d / D) * (x1 - x0);
  const Y = (v: number) => y0 + (v / V) * (y1 - y0);
  g.strokeStyle = 'rgba(236,230,216,0.18)';
  g.fillStyle = '#b9b3a6';
  g.lineWidth = 1;
  for (let v = 0; v <= V; v += 6000) {
    g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke();
    g.textAlign = 'right'; g.fillText(v.toLocaleString('en-US'), x0 - 6, Y(v));
  }
  g.textAlign = 'center';
  for (let d = 0; d <= D; d += 250) g.fillText(d.toLocaleString('en-US'), Math.min(X(d), x1 - 12), y0 + 11);
  g.fillText('Distance, millions of light-years', (x0 + x1) / 2, h - 8);
  const rate = medianRate(SUPERNOVAE, 200);
  g.strokeStyle = '#f0c15a'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(D), Y(rate * D)); g.stroke();
  g.fillStyle = 'rgba(159,214,207,0.75)';
  for (const [d, v] of SUPERNOVAE) if (d <= D && v <= V) { g.beginPath(); g.arc(X(d), Y(v), 2, 0, 7); g.fill(); }
  g.textAlign = 'left';
  g.fillStyle = '#b9b3a6';
  g.fillText('Speed away from us, km/s', x0 + 6, y1 + 6);
}
