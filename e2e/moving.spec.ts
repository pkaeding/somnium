import { expect, test } from './helpers';

test('How fast you are moving: four answers, each faster', async ({ sky }) => {
  await sky.open();
  await sky.load('how-fast-are-you-moving');
  await expect(sky.read('speed')).toContainText('km an hour');
  await expect(sky.label('You')).toBeVisible();
  await sky.load('how-fast-are-you-moving', 'orbit');
  await expect(sky.read('speed')).toContainText('29.8 km every second');
  await sky.load('how-fast-are-you-moving', 'galaxy');
  await expect(sky.read('speed')).toContainText('830,000');
  await expect(sky.label('The Sun')).toBeVisible();
  await sky.load('how-fast-are-you-moving', 'light');
  await expect(sky.read('warm')).toContainText('3.36');
  expect(await sky.litShare()).toBeGreaterThan(0.03);
});
