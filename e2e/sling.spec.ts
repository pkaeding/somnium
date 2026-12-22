import { expect, test } from './helpers';

test('Stealing speed: Voyager 2’s aim reaches Saturn, and other aims slow down or climb', async ({ sky, page }) => {
  await sky.open();
  await sky.load('slingshot');
  await expect(sky.read('outcome')).toContainText('You reached Saturn');
  await expect(sky.read('speed')).toContainText('gained');
  await expect(sky.label('Voyager 2')).toBeVisible();
  await page.locator('#ctl-try-brake').click();
  await expect(sky.read('speed')).toContainText('lost');
  await expect(sky.read('outcome')).toContainText('falls in toward the Sun');
  await expect(sky.read('saturn')).toContainText('Missed');
  await page.locator('#ctl-try-up').click();
  await expect(sky.read('outcome')).toContainText('out of the plane');
  await sky.load('slingshot', 'after');
  await expect(sky.read('outcome')).toContainText('You reached Saturn');
  await sky.slide('side', 180);
  await expect(sky.read('saturn')).toContainText('Missed');
});
