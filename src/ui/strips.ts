import { stripLookup } from '../core/skylight';
import { fitCanvas } from './canvas';

export interface SkyStrip { name: string; strong: boolean; picture: CanvasImageSource | null }
const REACH = 14;
const [PW, PH] = [1024, 512];
const pixels = new Map<CanvasImageSource, Uint8ClampedArray>();
function read(p: CanvasImageSource): Uint8ClampedArray {
  let d = pixels.get(p);
  if (!d) {
    const c = document.createElement('canvas');
    c.width = PW; c.height = PH;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(p, 0, 0, PW, PH);
    d = g.getImageData(0, 0, PW, PH).data;
    pixels.set(p, d);
  }
  return d;
}
/** The Milky Way unrolled, once for each kind of light, one under another. */
export function drawStrips(canvas: HTMLCanvasElement, strips: SkyStrip[]): void {
  const got = fitCanvas(canvas);
  if (!got) return;
  const { g, w, h } = got;
  const each = h / strips.length;
  const [sw, sh] = [Math.min(PW, Math.round(w - 16)), Math.max(8, Math.round(each - 20))];
  const look = stripLookup(sw, sh, REACH, PW, PH);
  strips.forEach((s, k) => {
    const y = k * each;
    g.fillStyle = s.strong ? '#f0c15a' : '#ece6d8';
    g.fillText(s.name, 8, y + 8);
    if (!s.picture) { g.fillStyle = '#15151f'; g.fillRect(8, y + 16, w - 16, sh); return; }
    const from = read(s.picture);
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const cg = c.getContext('2d')!;
    const im = cg.createImageData(sw, sh);
    look.forEach((p, i) => { for (let q = 0; q < 3; q++) im.data[i * 4 + q] = from[p * 4 + q]!; im.data[i * 4 + 3] = 255; });
    cg.putImageData(im, 0, 0);
    g.drawImage(c, 8, y + 16, w - 16, sh);
  });
}
