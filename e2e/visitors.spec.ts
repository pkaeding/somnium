import { expect, test } from './helpers';

test('Visitors from other stars: on the real date, by choice, and all together', async ({ sky, page }) => {
  await sky.open();
  await sky.load('visitors-from-other-stars');
  await sky.slide('day', 0);
  await expect(sky.read('now')).toContainText('1.36 times');
  expect(new Date(await sky.ms()).toISOString().slice(0, 10)).toBe('2025-10-29');
  await expect(sky.label('ATLAS')).toBeVisible();
  await page.locator('#ctl-who').selectOption('borisov');
  await expect(sky.read('found')).toContainText('Borisov');
  await sky.load('visitors-from-other-stars', 'all');
  await expect(sky.read('speeds')).toContainText('58 km');
});
