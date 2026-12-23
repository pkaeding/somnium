import { expect, test } from './helpers';

test('An Earth-sized telescope: one dish sees nothing, five places see the ring', async ({ sky, page }) => {
  await sky.open();
  await sky.load('earth-telescope');
  await expect(sky.label('Mexico')).toBeVisible();
  await expect(sky.read('fit')).toContainText('As good as these pieces allow', { timeout: 60_000 });
  await page.locator('#ctl-array').selectOption('one');
  await expect(sky.read('pieces')).toContainText('It takes two');
  await page.locator('#ctl-array').selectOption('first');
  await sky.slide('hours', 0);
  await expect(sky.read('on')).toContainText('Spain. M87 is too low for the others');
  await sky.load('earth-telescope', 'size');
  await sky.slide('wide', 3);
  await expect(sky.read('see')).toContainText('one blurred spot');
  await sky.slide('wide', 4.2);
  await expect(sky.read('see')).toContainText('dark middle');
});
