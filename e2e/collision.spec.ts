import { expect, test } from './helpers';

test('The next big collision: futures differ, the odds are counted, and stars are drawn', async ({ sky, page }) => {
  await sky.open();
  await sky.load('collision');
  await sky.slide('when', 0);
  await expect(sky.label('Andromeda')).toBeVisible();
  await expect(sky.read('odds')).toContainText('200 futures', { timeout: 60_000 });
  await page.locator('#ctl-jump-miss').click();
  await expect(sky.read('fate')).toContainText('do not merge');
  await page.locator('#ctl-jump-hit').click();
  await expect(sky.read('fate')).toContainText('They merge in');
  await sky.slide('when', 10000);
  await expect(sky.label('One new galaxy')).toBeVisible({ timeout: 30_000 });
  await sky.settle();
  expect(await sky.litShare()).toBeGreaterThan(0.02);
  await sky.load('collision', 'many');
  await expect(page.locator('#chart')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => window.__somnium.engine.collision.object.visible)).toBe(false);
});
