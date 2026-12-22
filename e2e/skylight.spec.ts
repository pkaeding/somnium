import { expect, test } from './helpers';

test('Other light: each kind draws its own sky, and the eye’s sky stays on the left', async ({ sky }) => {
  test.setTimeout(240_000);
  await sky.open();
  await sky.load('other-light');
  await sky.slide('share', 0);
  const seen = new Set<string>();
  for (let k = 0; k < 8; k++) {
    await sky.slide('band', k);
    await sky.settle();
    await sky.frames(2);
    expect(await sky.litShare()).toBeGreaterThan(0.3);
    seen.add((await sky.read('shows').textContent())!);
  }
  expect(seen.size).toBe(8);
  const all = await sky.litShare();
  await sky.slide('share', 1);
  await sky.frames(2);
  expect(await sky.litShare()).toBeLessThan(all);
});

test('Other light: eight strips on a phone, and gone afterwards', async ({ sky, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sky.open();
  await sky.load('other-light', 'all');
  await expect(page.locator('#chart')).toBeVisible();
  const box = (await page.locator('#chart').boundingBox())!;
  const canvas = (await page.locator('#chart canvas').boundingBox())!;
  expect(canvas.y + canvas.height).toBeLessThanOrEqual(box.y + box.height);
  await sky.load('night-sky');
  await expect(page.locator('#chart')).toBeHidden();
  expect(await page.evaluate(() => window.__somnium.engine.skylight.visible)).toBe(false);
});
