import { expect, test } from './helpers';

test('Kepler’s dream: Earth hangs still through the lunar day, and the far side never sees it', async ({ sky, page }) => {
  await sky.open();
  await sky.load('dream');
  await expect(sky.read('sun')).toContainText('Night');
  const place = async () => (await sky.label('Earth').boundingBox())!;
  await expect(sky.label('Earth')).toBeVisible();
  const a = await place();
  await sky.slide('day', 3);
  await expect(sky.read('sun')).toContainText('Day');
  await expect(sky.label('Earth')).toBeVisible();
  const b = await place();
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(220);
  await page.locator('#ctl-home').selectOption('far');
  await expect(sky.read('earth')).toContainText('Always below');
  await sky.settle();
  await expect(sky.label('Earth')).toBeHidden();
  await page.locator('#ctl-jump-eclipse').click();
  await expect(page.locator('#date')).toHaveValue(/^2028-12-31/);
  await expect(sky.read('earth')).toContainText('0% lit');
});
