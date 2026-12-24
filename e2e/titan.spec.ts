import { expect, test } from './helpers';

test('Falling on Titan: a soft landing, and wings that work', async ({ sky, page }) => {
  await sky.open();
  await sky.load('landing-on-titan');
  await expect(sky.read('speed')).toContainText('Titan 28 km/h');
  await page.locator('#ctl-thing').selectOption('drop');
  await expect(sky.read('like')).toContainText('snowflakes');
  await sky.load('landing-on-titan', 'fly');
  await expect(sky.read('can')).toContainText('Yes!');
  await page.locator('#ctl-where').selectOption('earth');
  await expect(sky.read('can')).toContainText('No.');
  await sky.load('landing-on-titan', 'real');
  await expect(sky.label('Titan')).toBeVisible();
});
