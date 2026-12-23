import { expect, test } from './helpers';

test('To the Moon: ride along, then miss, then hit the mark', async ({ sky, page }) => {
  await sky.open();
  await sky.load('to-the-moon');
  await sky.slide('hour', 61.6);
  await expect(sky.read('part')).toContainText('Over the top');
  await expect(sky.read('speed')).toContainText('0.9');
  await expect(sky.label('Apollo 11')).toBeVisible();
  await sky.load('to-the-moon', 'moon');
  await sky.slide('hour', 104);
  await expect(sky.read('far')).toContainText('111 km from the Moon');
  await expect(sky.label('Collins')).toBeVisible();
  await sky.load('to-the-moon', 'aim');
  await expect(sky.read('result')).toContainText('the Moon has moved on');
  await sky.slide('extra', -100);
  await expect(sky.read('result')).toContainText('falls back to Earth');
  await page.getByRole('button', { name: 'Aim as Apollo did' }).click();
  await expect(sky.read('result')).toContainText('swings round behind');
});
