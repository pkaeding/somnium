import { expect, test } from './helpers';

test('Squeeze the Sun: a white dwarf, a neutron star, then no way out', async ({ sky, page }) => {
  await sky.open();
  await sky.load('squeeze-the-sun');
  await sky.slide('k', 0.38);
  await expect(sky.read('is')).toContainText('A white dwarf');
  await expect(sky.label('The Earth')).toBeVisible();
  await sky.slide('k', 0.88);
  await expect(sky.read('is')).toContainText('A neutron star');
  await sky.slide('k', 1);
  await expect(sky.read('is')).toContainText('A black hole');
  await expect(sky.label('No way out')).toBeVisible();
  await page.locator('#ctl-thing').selectOption('earth');
  await expect(sky.read('leave')).toContainText('11 km a second');
});
