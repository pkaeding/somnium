import { expect, test } from './helpers';

test('Where space begins: climb, look from the side, and throw something into orbit', async ({ sky, page }) => {
  await sky.open();
  await sky.load('edge-of-space');
  await sky.slide('up', 4.48);
  await expect(sky.read('space')).toContainText('United States');
  await sky.slide('up', 4.65);
  await expect(sky.read('space')).toHaveText(/Yes/);
  await sky.load('edge-of-space', 'low');
  await expect(sky.label('Everest')).toBeVisible();
  await sky.load('edge-of-space', 'high');
  await expect(sky.label('Space Station')).toBeVisible();
  await sky.load('edge-of-space', 'throw');
  await expect(sky.read('result')).toContainText('It comes down');
  await page.getByRole('button', { name: 'Just enough' }).click();
  await expect(sky.read('result')).toContainText('never lands');
  await page.getByRole('button', { name: 'Away for good' }).click();
  await expect(sky.read('result')).toContainText('for good');
});
