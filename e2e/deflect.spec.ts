import { expect, test } from './helpers';

test('Moving an asteroid: early is easy, late is hopeless', async ({ sky, page }) => {
  await sky.open();
  await sky.load('move-an-asteroid');
  await expect(sky.read('result')).toContainText('It misses');
  await sky.slide('years', 0.5);
  await expect(sky.read('result')).toContainText('It still hits');
  await page.locator('#ctl-craft').selectOption('tug');
  await expect(sky.read('push')).toContainText('built up');
  await sky.load('move-an-asteroid', 'last');
  await sky.slide('hour', -2);
  await expect(sky.label('Earth')).toBeVisible();
  await sky.load('move-an-asteroid', 'real');
  await sky.slide('since', 5);
  await expect(sky.read('ahead')).toContainText('hours');
  await expect(sky.label('Didymos')).toBeVisible();
});
