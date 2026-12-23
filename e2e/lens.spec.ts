import { expect, test } from './helpers';

test('Light bent into rings: a ring, two pictures, four, and the view from the side', async ({ sky, page }) => {
  await sky.open();
  await sky.load('light-bent-into-rings');
  await sky.slide('off', 0);
  await expect(sky.read('see')).toContainText('A ring, 5.2 seconds');
  expect(await sky.litShare()).toBeGreaterThan(0.1);
  await sky.slide('off', 1.2);
  await expect(sky.read('see')).toContainText('2 pictures');
  await sky.slide('off', 0);
  await page.locator('#ctl-kind').selectOption('quasar');
  await page.locator('#ctl-squash').check();
  await expect(sky.read('see')).toContainText('4 pictures');
  await sky.load('light-bent-into-rings', 'side');
  await expect(sky.label('Heavy galaxy')).toBeVisible();
});
