import { expect, test } from './helpers';

test('The oldest light: even until the contrast is turned up, followed on its way, and grown into a web', async ({ sky, page }) => {
  await sky.open();
  await sky.load('oldest-light');
  await sky.slide('boost', 0);
  await expect(sky.read('looks')).toContainText('perfectly even');
  /** Spread of brightness across the sky, away from the panels. */
  const spread = async () => {
    const png = (await page.locator('#sky').screenshot({ style: '.panel, #labels { visibility: hidden !important; }' })).toString('base64');
    return page.evaluate(async (b) => {
      const img = new Image(); img.src = `data:image/png;base64,${b}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
      const d = g.getImageData(img.width * 0.35, img.height * 0.2, img.width * 0.3, img.height * 0.5).data, v: number[] = [];
      for (let i = 0; i < d.length; i += 4) v.push(d[i]! - d[i + 2]!);
      const m = v.reduce((a, x) => a + x, 0) / v.length;
      return Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / v.length);
    }, png);
  };
  expect(await spread()).toBeLessThan(2);
  await sky.slide('boost', 3.8);
  expect(await spread()).toBeGreaterThan(15);
  await sky.load('oldest-light', 'path');
  await sky.slide('trip', 0);
  await expect(sky.read('gap')).toContainText('the gap is growing');
  await expect(sky.label('The oldest light')).toBeVisible();
  await sky.slide('trip', 1);
  await expect(sky.read('gap')).toContainText('just arrived');
  await sky.load('oldest-light', 'grow');
  await sky.slide('along', 0);
  await expect(sky.read('what')).toContainText('fog has just cleared');
  await sky.slide('along', 1);
  await expect(sky.read('what')).toContainText('cosmic web');
  expect(await sky.litShare()).toBeGreaterThan(0.05);
  await sky.load('solar-system');
  expect(await page.evaluate(() => [window.__somnium.engine.web.object.visible, window.__somnium.engine.skylight.object.visible])).toEqual([false, false]);
});
