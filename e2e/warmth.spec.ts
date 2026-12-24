import { expect, test } from './helpers';

test('Why Venus is so hot: with its air, without it, and beside Mercury', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-venus-is-so-hot');
  await expect(sky.read('temp')).toHaveText(/464 °C/);
  await page.locator('#ctl-air').uncheck();
  await expect(sky.read('temp')).toContainText('minus 44 °C');
  await page.locator('#ctl-place').selectOption('earth');
  await expect(sky.read('temp')).toContainText('15 °C');
  await page.locator('#ctl-place').selectOption('mercury');
  await expect(sky.read('temp')).toContainText('16');
  await sky.load('why-venus-is-so-hot', 'real');
  await expect(sky.read('see')).toContainText('clouds');
});
