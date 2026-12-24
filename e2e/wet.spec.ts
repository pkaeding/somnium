import { expect, test } from './helpers';

test('Where water stays wet: the belt leaves us behind, and a red dwarf keeps its own', async ({ sky, page }) => {
  await sky.open();
  await sky.load('where-water-stays-wet');
  await expect(sky.read('in')).toContainText('Earth and Mars');
  await sky.slide('age', 6.5);
  await expect(sky.read('in')).not.toContainText('Earth');
  await sky.load('where-water-stays-wet', 'others');
  await expect(sky.read('who')).toContainText('Planets e, f');
  await page.locator('#ctl-star').selectOption('sirius');
  await expect(sky.read('belt')).toContainText('4.8');
});
