import { expect, test } from './helpers';

test('Comets: the tail points away from the Sun, coming and going', async ({ sky, page }) => {
  await sky.open();
  await sky.load('comets');
  const speed = async () => parseFloat((await sky.read('speed').textContent())!.match(/([\d.]+) km/)![1]!);
  await sky.slide('days', 0);
  expect(await speed()).toBeGreaterThan(50);
  await sky.slide('days', 150);
  expect(await speed()).toBeLessThan(30);
  await expect(sky.label('Halley’s Comet')).toBeVisible();
  // Gas a tail's length downwind is lit; the same distance toward the Sun is dark.
  await sky.load('comets', 'close');
  await page.locator('#ctl-dust').uncheck();
  const [lit, dark] = await page.evaluate(async () => {
    const e = window.__somnium.engine;
    const r = e.comets.position(e.clock.ms)!;
    const d = Math.hypot(...r);
    const at = (k: number) => e.project([0, 1, 2].map((i) => r[i]! * (1 + k / d) - e.last!.eye[i]!) as [number, number, number])!;
    return [at(0.12), at(-0.12)];
  });
  await sky.frames(3);
  const blue = (p: { x: number; y: number }) => page.screenshot({ clip: { x: p.x - 8, y: p.y - 8, width: 16, height: 16 }, style: '.panel, #labels { visibility: hidden !important; }' }).then((b) => page.evaluate(async (s) => {
    const img = new Image(); img.src = `data:image/png;base64,${s}`; await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, 16, 16).data; let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += Math.max(0, px[i + 2]! - px[i]!);
    return sum / 256;
  }, b.toString('base64')));
  expect(await blue(lit)).toBeGreaterThan((await blue(dark)) + 15);
});

test('Comets: Hale-Bopp hangs in the evening sky of 1997, and leaves with its scene', async ({ sky, page }) => {
  await sky.open();
  await sky.load('comets', 'sky');
  await page.locator('#ctl-comet').selectOption('hale-bopp');
  await page.evaluate(() => { const e = window.__somnium.engine; e.go(e.view, { instant: true }); });
  await sky.settle();
  expect(new Date(await sky.ms()).getUTCFullYear()).toBe(1997);
  await expect(sky.label('Comet Hale-Bopp')).toBeVisible();
  await sky.load('night-sky');
  await expect(sky.label('Comet Hale-Bopp')).toBeHidden();
});

test('no scene runs its clock absurdly fast', async ({ sky, page }) => {
  await sky.open();
  // Milliseconds passed off as seconds once sent Halley's Comet flying at 1,000 days a second.
  const fast = await page.evaluate(() => {
    const { app, engine, scenes } = window.__somnium;
    return scenes.flatMap((s) => s.views.map((v) => {
      engine.clock.rate = 1;
      app.load(s.id, { instant: true, view: v });
      engine.clock.playing = false;
      return { at: `${s.id}:${v}`, days: Math.abs(engine.clock.rate) / 86400 };
    })).filter((x) => x.days > 60);
  });
  expect(fast).toEqual([]);
});
