// Screenshots of scenes, for looking at. Usage: node scripts/shots.mjs [scene[:view]...]
// Env: OUT=dir  SIZE=1280x800  URL=http://localhost:4173  Q=low
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = process.env.OUT ?? 'screenshots';
mkdirSync(out, { recursive: true });
const [width, height] = (process.env.SIZE ?? '1280x800').split('x').map(Number);
const base = process.env.URL ?? 'http://localhost:4173';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width, height } });
const problems = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|software WebGL/i.test(m.text())) problems.push(m.text().slice(0, 600)); });
p.on('pageerror', (e) => problems.push(`${e}\n${e.stack}`.slice(0, 900)));
await p.goto(`${base}/?now=2026-12-21T22:00:00Z&q=${process.env.Q ?? 'low'}`);
await p.waitForFunction(() => window.__somnium, null, { timeout: 60000 }).catch(() => {});
if (!(await p.evaluate(() => !!window.__somnium))) { console.log('did not boot', problems); process.exit(1); }
const all = await p.evaluate(() => window.__somnium.scenes.flatMap((s) => s.views.map((v) => `${s.id}:${v}`)));
const want = process.argv.slice(2);
const list = want.length ? all.filter((x) => want.some((w) => x === w || x.startsWith(`${w}:`))) : all;
for (const item of list) {
  const [id, view] = item.split(':');
  await p.evaluate(([i, v]) => { window.__somnium.app.load(i, { instant: true, view: v }); window.__somnium.engine.clock.playing = false; }, [id, view]);
  await p.waitForFunction(() => window.__somnium.engine.settled, null, { timeout: 90000 }).catch(() => problems.push(`${item}: never settled`));
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/${id}--${view}.png` });
}
console.log(`${list.length} shots`, problems.length ? [...new Set(problems)] : 'no problems');
await b.close();
