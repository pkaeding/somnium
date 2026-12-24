import { expect, test } from './helpers';

test('How many galaxies: an empty spot fills up while you stare', async ({ sky }) => {
  await sky.open('', true);
  await sky.load('how-many-galaxies');
  await expect(sky.label('The spot')).toBeVisible();
  await expect(sky.label('The Moon’s size')).toBeVisible();
  await sky.load('how-many-galaxies', 'patch');
  await sky.slide('k', 0);
  await expect(sky.read('count')).toHaveText('0');
  const empty = await sky.litShare();
  await sky.slide('k', 1);
  await expect(sky.read('count')).toHaveText('10,000');
  expect(await sky.litShare()).toBeGreaterThan(empty + 0.01);
});
