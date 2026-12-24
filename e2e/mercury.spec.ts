import { expect, test } from './helpers';

test('Mercury’s backwards Sun: a long day, and a Sun that turns back', async ({ sky, page }) => {
  await sky.open();
  await sky.load('mercurys-backwards-sun');
  await expect(sky.read('rise')).toContainText('Two');
  await sky.slide('day', 0);
  await expect(sky.read('sun')).toContainText('going backwards');
  await sky.slide('day', 44);
  await expect(sky.read('sun')).toHaveText(/Up$/);
  await page.locator('#ctl-place').selectOption('0');
  await expect(sky.read('rise')).toContainText('One');
  await sky.load('mercurys-backwards-sun', 'sky');
  await expect(sky.label('East')).toBeVisible();
});
