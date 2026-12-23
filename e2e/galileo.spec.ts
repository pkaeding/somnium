import { expect, test } from './helpers';

test('What Galileo saw: his nights, his words, and two schemes for Venus', async ({ sky, page }) => {
  await sky.open();
  await sky.load('galileo');
  await expect(page.locator('#eyepiece')).toBeVisible();
  await sky.load('galileo', 'jupiter');
  await expect(sky.read('wrote')).toContainText('fixed stars');
  await sky.slide('night', 6);
  await expect(sky.read('wrote')).toContainText('four little stars');
  await page.locator('#ctl-names').click();
  await expect(sky.label('Ganymede')).toBeVisible();
  await sky.load('galileo', 'venus');
  await sky.slide('day', 135);
  await expect(sky.read('lit')).toContainText(/^\D*1?\d%/);
  await sky.load('galileo', 'plan');
  await expect(page.locator('#eyepiece')).toBeHidden();
  await page.locator('#ctl-scheme').selectOption('earth');
  await expect(sky.read('say')).toContainText('can’t be right');
});
