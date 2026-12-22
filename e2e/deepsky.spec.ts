import { expect, test } from './helpers';

const dist = (page: import('@playwright/test').Page) => page.evaluate(() => { const v = window.__somnium.engine.view; return v.mode === 'orbit' ? v.dist : 0; });

test('Q12: Andromeda and the Magellanic Clouds are there to see, and gone from a city', async ({ sky, page }) => {
  test.setTimeout(240_000);
  await sky.open('', true);
  await sky.load('visible-stars', 'andromeda');
  await expect(sky.label('Andromeda Galaxy')).toBeVisible();
  await sky.slide('limit', 3);
  await expect(sky.label('Andromeda Galaxy')).toBeHidden();
  await sky.load('visible-stars', 'clouds');
  await expect(sky.label('Large Magellanic Cloud')).toBeVisible();
  await expect(sky.label('Small Magellanic Cloud')).toBeVisible();
  // The glow itself, not just the name: compare the patch of sky with and without it.
  const patch = async () => {
    const at = await page.evaluate(() => { const e = window.__somnium.engine; const v = e.view; return e.project(v.mode === 'orbit' && v.target.kind === 'point' ? v.target.pos : [1, 0, 0])!; });
    return (await page.screenshot({ clip: { x: at.x - 30, y: at.y - 30, width: 60, height: 60 } })).length;
  };
  const shown = await patch();
  await page.locator('#ctl-deep').uncheck();
  await sky.frames(3);
  await expect(sky.label('Large Magellanic Cloud')).toBeHidden();
  expect(await patch()).toBeLessThan(shown * 0.8);
});

test('clicking a name flies there and says what is real', async ({ sky, page }) => {
  test.setTimeout(240_000);
  await sky.open();
  await sky.load('visible-stars', 'andromeda');
  await sky.label('Andromeda Galaxy').click();
  await expect(page.locator('#info-name')).toHaveText('Andromeda Galaxy');
  await expect(page.locator('#info-text')).toContainText('the fine structure is illustrative');
  await expect(page.locator('#info-dist')).toContainText('2.50 million light-years');
  await sky.settle();
  expect(await page.evaluate(() => window.__somnium.engine.last!.sunDist / 63241)).toBeGreaterThan(2e6);
  expect(await sky.litShare()).toBeGreaterThan(0.02);
});

const PARTS = 3;
for (let part = 0; part < PARTS; part++) test(`every stop of the tour arrives and shows something, part ${part + 1} of ${PARTS}`, async ({ sky, page }) => {
  test.setTimeout(600_000);
  await page.setViewportSize({ width: 910, height: 500 });
  await sky.open('scene=grand-tour');
  const stops = await page.locator('#ctl-stop option').allTextContents();
  expect(stops.length).toBeGreaterThanOrEqual(12);
  let far = 0;
  for (let i = part; i < stops.length; i += PARTS) {
    await page.locator('#ctl-stop').selectOption(String(i));
    await page.evaluate(() => { const e = window.__somnium.engine; e.go(e.view, { instant: true }); });
    await sky.settle();
    await sky.frames(2);
    await expect(sky.read('text')).not.toBeEmpty();
    expect(await sky.litShare(), stops[i]).toBeGreaterThan(0.0005);
    await page.screenshot({ path: `screenshots/tour-${String(i + 1).padStart(2, '0')}.png` });
    far = await page.evaluate(() => window.__somnium.engine.last!.sunDist);
  }
  // The last stop looks back from beyond Andromeda.
  if (stops.length % PARTS === (part + 1) % PARTS) expect(far / 63241).toBeGreaterThan(2.5e6);
});

test('Sagittarius A*: a black shadow of the right size, with bent light only near it', async ({ sky, page }) => {
  test.setTimeout(240_000);
  await sky.open('scene=grand-tour', true);
  const active = () => page.evaluate(() => window.__somnium.engine.blackHoles.active);
  expect(await active()).toBe(false);
  const stop = await page.locator('#ctl-stop option').allTextContents();
  await page.locator('#ctl-stop').selectOption(String(stop.findIndex((s) => s.includes('Sagittarius A*'))));
  await page.evaluate(() => { const e = window.__somnium.engine; e.go(e.view, { instant: true }); });
  await sky.settle();
  await sky.frames(3);
  expect(await active()).toBe(true);
  // Look from high above the disc, where nothing crosses in front of the shadow.
  const px = await page.evaluate(() => {
    const e = window.__somnium.engine;
    const v = e.view;
    if (v.mode !== 'orbit' || v.target.kind !== 'point') throw new Error('no target');
    v.pitch = 1.5;
    const rs = v.target.min / 5;
    const D = v.dist / rs;
    return { at: e.project(e.last!.pose.forward)!, r: Math.asin((Math.sqrt(27) / 2) * Math.sqrt(1 - 1 / D) / D) / e.last!.radPerPx };
  });
  await sky.frames(3);
  const png = (await page.locator('#sky').screenshot({ style: '.panel, #labels { visibility: hidden !important; }' })).toString('base64');
  const dark = await page.evaluate(async ({ png, at }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${png}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(Math.round(at.x), Math.round(at.y), 300, 1).data;
    let r = 0;
    while (r < 300 && d[r * 4]! + d[r * 4 + 1]! + d[r * 4 + 2]! <= 45) r++;
    return r;
  }, { png, at: px.at });
  expect(dark / px.r).toBeGreaterThan(0.9);
  expect(dark / px.r).toBeLessThan(1.1);
  const near = await dist(page);
  for (let i = 0; i < 25; i++) await page.evaluate(() => window.__somnium.engine.zoom(0.4));
  await sky.frames(2);
  expect(await dist(page)).toBeGreaterThan(near * 1000);
  expect(await active()).toBe(false);
});
