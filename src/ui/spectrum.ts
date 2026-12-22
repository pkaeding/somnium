import { etched, fluxAt, rainbow, SEEN, stretch, type Element } from '../core/spectrum';

export interface Strip { label: string; flux: Float32Array; strong?: boolean }
export interface SpectrumLook {
  strips: Strip[];
  element: Element;
  /** Share of the speed of light, moving away. */
  beta: number;
  /** Draw the brightness as a curve above the strip. */
  graph: boolean;
}
const LEFT = 8;

/** The rainbow strips, with an element's own lines from a laboratory underneath. */
export function drawSpectrum(canvas: HTMLCanvasElement, look: SpectrumLook): void {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d')!;
  g.scale(dpr, dpr);
  g.font = '12px sans-serif';
  g.textBaseline = 'middle';
  const many = look.strips.length > 1;
  const x0 = many ? Math.min(118, w * 0.3) : LEFT;
  const wide = w - x0 - LEFT;
  const at = (nm: number) => x0 + ((nm - SEEN[0]) / (SEEN[1] - SEEN[0])) * wide;
  const z = stretch(look.beta);
  const lab = 22;
  const curve = look.graph ? (h - lab - 24) * 0.55 : 0;
  const rows = h - lab - 24 - curve;
  const each = rows / look.strips.length;
  const n = Math.round(wide * dpr);
  look.strips.forEach((s, k) => {
    // The brightest visible point sets the scale, so a dim star's lines are as clear as a bright one's.
    let top = 1e-6;
    for (let nm = SEEN[0]; nm <= SEEN[1]; nm++) top = Math.max(top, fluxAt(s.flux, nm / z));
    const y = curve + k * each;
    for (let i = 0; i < n; i++) {
      const nm = SEEN[0] + ((i + 0.5) / n) * (SEEN[1] - SEEN[0]);
      const light = Math.min(1, etched(s.flux, nm / z) / top) ** 0.8;
      const [r, gr, b] = rainbow(nm).map((c) => Math.round(255 * c * light));
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(x0 + i / dpr, y, 1 / dpr + 0.3, each - (many ? 3 : 0));
    }
    if (many) { g.fillStyle = s.strong ? '#f0c15a' : '#ece6d8'; g.fillText(s.label, LEFT, y + each / 2 - 1, x0 - LEFT - 6); }
    if (curve) {
      g.beginPath();
      for (let i = 0; i <= n; i += 1) {
        const v = fluxAt(s.flux, (SEEN[0] + (i / n) * (SEEN[1] - SEEN[0])) / z) / top;
        g.lineTo(x0 + i / dpr, curve - 4 - v * (curve - 8));
      }
      g.strokeStyle = '#ece6d8'; g.lineWidth = 1.2; g.stroke();
    }
  });
  // The same element glowing in a laboratory, standing still.
  const y = h - lab;
  g.fillStyle = '#000'; g.fillRect(x0, y, wide, lab - 4);
  for (const nm of look.element.lines) {
    if (nm < SEEN[0] || nm > SEEN[1]) continue;
    g.fillStyle = `rgb(${rainbow(nm).map((c) => Math.round(80 + 175 * c)).join(',')})`;
    g.fillRect(at(nm) - 1, y, 2, lab - 4);
    g.strokeStyle = 'rgba(236,230,216,0.6)'; g.lineWidth = 1; g.setLineDash([2, 3]);
    g.beginPath(); g.moveTo(at(nm), y); g.lineTo(at(nm), many ? 0 : curve + each * 0.72); g.stroke();
    g.setLineDash([]);
  }
  const caption = many ? look.element.name : look.element.id === 'titanium' ? 'Titanium oxide: where its steps begin' : `${look.element.name} glowing in a laboratory`;
  g.fillStyle = '#0c0c14';
  const tw = g.measureText(caption).width + 8;
  g.fillRect(many ? w - LEFT - tw : LEFT - 2, y - 19, tw, 16);
  g.fillStyle = '#b9b3a6';
  if (many) g.fillText('In the lab', LEFT, y + lab / 2 - 2);
  g.textAlign = many ? 'right' : 'left';
  g.fillText(caption, many ? w - LEFT : LEFT, y - 11);
  g.textAlign = 'left';
}
