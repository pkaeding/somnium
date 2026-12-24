import { expect, test } from './helpers';

test('When planets meet: 2020 up close, 7 BC three times, and far apart in space', async ({ sky, page }) => {
  await sky.open();
  await sky.load('when-planets-meet');
  await sky.slide('off', 0);
  await expect(sky.read('apart')).toContainText('0.10° apart: a fifth');
  await page.locator('#ctl-pick').selectOption('bc');
  await sky.frames(3);
  await sky.settle();
  await expect(sky.read('how')).toContainText('Three times that year, never closer than 1.0°');
  await sky.slide('off', 0);
  await expect(page.locator('#ctl-off').locator('xpath=ancestor::*[1]')).toContainText('7 BC');
  await expect(sky.label('Jupiter')).toBeVisible();
  await sky.load('when-planets-meet', 'space');
  await expect(sky.read('gap')).toContainText('million km apart');
  await expect(sky.label('Saturn')).toBeVisible();
});
