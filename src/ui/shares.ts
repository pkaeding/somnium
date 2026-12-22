import { fitCanvas } from './canvas';

/** One bar per row, split into coloured shares that add up to the full width. */
export function drawShares(canvas: HTMLCanvasElement, rows: { name: string; shares: readonly number[]; lit: boolean }[], colors: readonly string[], key: readonly string[]): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got;
  const x0 = 82, x1 = w - 10;
  // The key wraps onto as many lines as it needs.
  let kx = 10, ky = 8;
  g.textAlign = 'left';
  key.forEach((name, i) => {
    const wide = g.measureText(name).width + 30;
    if (kx + wide > w && kx > 10) { kx = 10; ky += 17; }
    g.fillStyle = colors[i]!; g.fillRect(kx, ky - 5, 10, 10);
    g.fillStyle = '#d9d3c6'; g.fillText(name, kx + 15, ky);
    kx += wide;
  });
  const top = ky + 16, each = (h - top) / rows.length;
  if (each < 14) g.font = '9px sans-serif';
  rows.forEach((r, i) => {
    const y = top + i * each, tall = Math.max(3, each - 4);
    g.globalAlpha = r.lit ? 1 : 0.35;
    g.fillStyle = '#ece6d8'; g.fillText(r.name, 10, y + tall / 2);
    let x = x0;
    r.shares.forEach((s, k) => { const wide = s * (x1 - x0); g.fillStyle = colors[k]!; g.fillRect(x, y, Math.max(0, wide - (s < 1 ? 1 : 0)), tall); x += wide; });
  });
  g.globalAlpha = 1;
}
