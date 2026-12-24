import { expect, test } from './helpers';

test('The planet on its side: decades of day, and a knock that tips it', async ({ sky, page }) => {
  await sky.open();
  await sky.load('uranus-on-its-side');
  await sky.slide('lat', 90);
  await sky.slide('year', 2028);
  await expect(sky.read('sun')).toContainText('Never sets');
  await expect(sky.read('long')).toContainText('42 years');
  await sky.slide('year', 1990);
  await expect(sky.read('sun')).toContainText('Never rises');
  await sky.load('uranus-on-its-side', 'knock');
  await page.getByRole('button', { name: 'Throw it' }).click();
  await expect(sky.read('lean')).toContainText('just how it lies today', { timeout: 20000 });
  await sky.slide('off', 0);
  await page.getByRole('button', { name: 'Throw it' }).click();
  await expect(sky.read('lean')).toContainText('0°. The real one', { timeout: 20000 });
});
