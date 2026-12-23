import { expect, test } from './helpers';

test('How it all ends: starlight, then embers, then black holes, then nothing', async ({ sky, page }) => {
  await sky.open();
  await sky.load('the-end');
  await sky.slide('along', 0);
  await expect(sky.read('when')).toContainText('100 million years');
  const now = await sky.litShare();
  await sky.slide('along', 0.55);
  await expect(sky.read('what')).toContainText('Embers');
  expect(await sky.litShare()).toBeLessThan(now * 0.7);
  await page.locator('#controls').getByRole('button', { name: 'Our own black hole’s end' }).click();
  await expect(sky.read('when')).toContainText('87 zeros');
  await sky.slide('along', 1);
  await expect(sky.read('what')).toContainText('The dark');
  expect(await sky.litShare()).toBeLessThan(0.001);
});
