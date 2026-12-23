import { expect, test } from './helpers';

test('Measuring the Earth: two sticks, a flat rival, and your own shadows', async ({ sky, page }) => {
  await sky.open();
  await sky.load('measure-the-earth');
  await expect(sky.label('Alexandria')).toBeVisible();
  await expect(sky.read('verdict')).toContainText('40,000 km');
  await page.locator('#ctl-model').selectOption('flat');
  await expect(sky.read('verdict')).toContainText('can’t rule this out');
  await page.locator('#ctl-city').selectOption('stockholm');
  await expect(sky.read('verdict')).toContainText('Wrong');
  await sky.load('measure-the-earth', 'you');
  await sky.slide('far', 5);
  await expect(sky.read('sum')).toContainText('should be longer');
  await sky.slide('far', 28);
  await expect(sky.read('sum')).toContainText('km round');
});
