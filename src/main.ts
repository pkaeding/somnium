import './style.css';
import { fixClusters } from './core/deepsky';
import { decodeMeta, decodeStars } from './core/stars';
import type { Quality } from './render/frame';
import { Engine } from './render/engine';
import { SCENES } from './scenes';
import { App } from './ui/app';

function pickQuality(asked: string | null): Quality {
  if (asked === 'low' || asked === 'medium' || asked === 'high') return asked;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'low';
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'low';
  return /intel|mali|adreno|powervr/i.test(name) && !/arc/i.test(name) ? 'medium' : 'high';
}

async function boot(): Promise<void> {
  const root = document.getElementById('app')!;
  const params = new URLSearchParams(location.search);
  const base = import.meta.env.BASE_URL;
  const get = async (f: string) => {
    const r = await fetch(`${base}data/${f}`);
    if (!r.ok) throw new Error(`Could not load ${f} (${r.status})`);
    return r;
  };
  const [stars, velocities, meta] = await Promise.all([get('stars.bin').then((r) => r.arrayBuffer()), get('velocities.bin').then((r) => r.arrayBuffer()), get('catalog.json').then((r) => r.json())]);
  const catalog = decodeStars(stars, velocities);
  fixClusters(catalog);
  const engine = new Engine(root.querySelector<HTMLCanvasElement>('#sky')!, root.querySelector('#labels')!, catalog, decodeMeta(meta), pickQuality(params.get('q')));
  // ?now= pins "today" so tests and shared links are repeatable.
  const now = Date.parse(params.get('now') ?? '');
  const app = new App(engine, root, Number.isFinite(now) ? now : Date.now());
  if (params.has('now')) engine.adaptive = false;
  // For tests on machines without a graphics card: draw the sky with fewer pixels, leaving the page itself alone.
  const res = Number(params.get('res'));
  if (res >= 0.25 && res <= 2) engine.setResolution(res);
  app.fromHash(true);
  engine.start();
  root.classList.add('ready');
  window.__somnium = { engine, app, scenes: SCENES.map((s) => ({ id: s.id, views: s.views.map((v) => v.id) })) };
}

declare global {
  interface Window { __somnium: { engine: Engine; app: App; scenes: { id: string; views: string[] }[] } }
}
boot().catch((e: unknown) => {
  console.error(e);
  const m = document.getElementById('fatal')!;
  m.hidden = false;
  m.querySelector('p')!.textContent = e instanceof Error && /WebGL/i.test(e.message)
    ? 'This page needs WebGL 2, and the browser could not start it. Try another browser, or turn on hardware acceleration in its settings.'
    : `The sky did not load: ${e instanceof Error ? e.message : String(e)}. Reload to try again.`;
});
