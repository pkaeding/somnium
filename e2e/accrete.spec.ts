import { expect, test } from './helpers';

test('Where planets came from: grow some, roll again, and compare with ours', async ({ sky, page }) => {
  await sky.open();
  await sky.load('where-planets-came-from');
  await sky.slide('age', 3.9);
  await expect(sky.read('now')).toContainText('about a hundred');
  await page.getByRole('button', { name: 'Skip to the end' }).click();
  await expect(sky.read('now')).toContainText('It is over');
  const first = await sky.read('big').textContent();
  await page.getByRole('button', { name: 'Roll again' }).click();
  await page.getByRole('button', { name: 'Skip to the end' }).click();
  await expect(sky.read('big')).not.toHaveText(first!);
  await page.getByRole('button', { name: 'How ours turned out' }).click();
  await sky.settle();
  await expect(sky.label('Jupiter')).toBeVisible();
});
