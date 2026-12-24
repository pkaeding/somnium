import { expect, test } from './helpers';

test('Is Pluto a planet: heavy enough it would be, and the count goes up and down', async ({ sky, page }) => {
  await sky.open();
  await sky.load('is-pluto-a-planet');
  await expect(sky.read('is')).toContainText('A dwarf planet');
  await sky.slide('more', 2);
  await expect(sky.read('is')).toHaveText(/A planet/);
  await page.locator('#ctl-world').selectOption('mars');
  await expect(sky.read('rule')).toContainText('54');
  await sky.load('is-pluto-a-planet', 'count');
  await expect(sky.read('count')).toContainText('8');
  await sky.slide('year', 1820);
  await expect(sky.read('count')).toContainText('11, 4 of them tiny');
  await sky.slide('year', 1950);
  await expect(sky.read('news')).toContainText('Tombaugh');
});
