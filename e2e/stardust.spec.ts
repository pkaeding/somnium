import { expect, test } from './helpers';

test('Exploded stars: the bubble grows, the iron is charted, and near blasts are worse than far ones', async ({ sky, page }) => {
  await sky.open();
  await sky.load('stardust');
  await sky.slide('ago', 0);
  await expect(sky.read('count')).toHaveText('None yet');
  await expect(sky.read('size')).toHaveText('Not begun');
  await expect(page.locator('#chart')).toBeVisible();
  await sky.slide('ago', 1);
  await expect(sky.read('size')).toContainText('inside');
  await expect(sky.label('Sun')).toBeVisible();
  await sky.load('stardust', 'now');
  await expect(sky.label('Taurus')).toBeVisible();
  await expect(page.locator('#chart')).toBeHidden();
  await sky.slide('far', 20);
  await expect(sky.read('harm')).toContainText('Very bad');
  await expect(sky.read('next')).toHaveText('No star we know of');
  await sky.slide('far', 300);
  await expect(sky.read('next')).toContainText('Spica');
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.bubble.object.visible, window.__somnium.engine.neighbourhood.object.visible])).toEqual([false, false]);
});
