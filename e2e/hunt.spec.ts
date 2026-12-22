import { expect, test } from './helpers';

test('Finding hidden worlds: a giant is easy, another Earth takes the best telescope and years', async ({ sky, page }) => {
  await sky.open();
  await sky.load('hidden-worlds');
  await expect(sky.read('found')).toContainText('Yes');
  await expect(page.locator('#chart')).toBeVisible();
  expect(await sky.litShare()).toBeGreaterThan(0.05);
  await page.locator('#ctl-world').selectOption('earth');
  await expect(sky.read('found')).toContainText('no times');
  await sky.slide('days', Math.log10(4.1 * 365.25));
  await page.locator('#ctl-tool').selectOption('small');
  await expect(sky.read('found')).toContainText('lost in the scatter');
  await page.locator('#ctl-tool').selectOption('best');
  await expect(sky.read('found')).toContainText('Yes');
  await page.locator('#ctl-world').selectOption('51peg');
  await expect(sky.read('found')).toContainText('misses the star');
  await sky.load('hidden-worlds', 'wobble');
  await page.locator('#ctl-world').selectOption('jupiter');
  await expect(sky.read('found')).toContainText('One orbit takes 11.9 years');
  await expect(sky.label('To Earth')).toBeVisible();
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.hunt.object.visible)).toBe(false);
});
