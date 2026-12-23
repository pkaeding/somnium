import { expect, test } from './helpers';

test('Parking a telescope: Webb loops, one place loses its rock and another keeps it', async ({ sky, page }) => {
  await sky.open();
  await sky.load('where-to-park-a-telescope');
  await expect(sky.label('Webb')).toBeVisible();
  await sky.load('where-to-park-a-telescope', 'five');
  await expect(sky.read('fate')).toContainText('still here');
  await page.locator('#ctl-spot').selectOption('2');
  await expect(sky.read('what')).toContainText('Webb');
  await expect(sky.read('fate')).toContainText('gone', { timeout: 20000 });
});
