import { expect, test } from './helpers';

test('Finding a hidden planet: hunt for Neptune by its pull, then look at Planet Nine', async ({ sky, page }) => {
  await sky.open();
  await sky.load('finding-a-hidden-planet');
  await expect(sky.read('fit')).toContainText('Hardly');
  await page.getByRole('button', { name: 'Look through the telescope' }).click();
  await expect(sky.read('result')).toContainText('Nothing there');
  await sky.slide('far', 30);
  await sky.slide('at', 328);
  await expect(sky.read('fit')).toContainText('almost perfectly');
  await expect(sky.read('result')).toContainText('There it is');
  await sky.load('finding-a-hidden-planet', 'nine');
  await expect(sky.read('nine')).toContainText('4.4');
  await expect(sky.label('Planet Nine\\?')).toBeVisible();
});
