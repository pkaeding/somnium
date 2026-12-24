import { expect, test } from './helpers';

test('Why rockets are so big: one piece never makes it, three do', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-rockets-are-so-big');
  await expect(sky.read('size')).toContainText('Can’t be done');
  await expect(sky.label('No size is big enough')).toBeVisible();
  await sky.slide('stages', 3);
  await expect(sky.read('size')).toContainText('39 times what it carries');
  await sky.load('why-rockets-are-so-big', 'saturn');
  await expect(sky.read('weight')).toContainText('2,850 tonnes');
  await page.getByRole('button', { name: 'Burn the next stage' }).click();
  await expect(sky.read('stage')).toContainText('The first stage is gone', { timeout: 20000 });
  await expect(sky.read('speed')).toContainText('km every second');
});
