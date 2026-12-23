import { expect, test } from './helpers';

test('Rainbow: the Sun sets its height, a drop sets its angle, and ice makes a ring', async ({ sky, page }) => {
  await sky.open();
  await sky.load('rainbow');
  expect(await sky.litShare()).toBeGreaterThan(0.3);
  await expect(sky.read('height')).toContainText('24°');
  await sky.slide('sun', 50);
  await expect(sky.read('height')).toContainText('Below the ground');
  await sky.load('rainbow', 'drop');
  await sky.slide('hit', 0.86);
  await expect(sky.read('angle')).toContainText('42.2° for red');
  await page.locator('#ctl-many').check();
  await expect(sky.label('To your eye')).toBeVisible();
  await sky.load('rainbow', 'ice');
  await expect(sky.read('ring')).toContainText('22°');
});
