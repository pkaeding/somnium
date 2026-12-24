import { expect, test } from './helpers';

test('Storms on Jupiter: the wind blows and the spot shrinks', async ({ sky }) => {
  await sky.open();
  await sky.load('jupiters-storms');
  await sky.slide('year', 1890);
  await expect(sky.read('size')).toContainText('40,000 km wide: 3.1 Earths');
  await sky.slide('year', 2017);
  await expect(sky.read('size')).toContainText('1.3 Earths');
  await expect(sky.label('The Great Red Spot')).toBeVisible();
  await expect(sky.read('days')).not.toHaveText(/\b0\.0/, { timeout: 15000 });
  await sky.load('jupiters-storms', 'real');
  await expect(sky.label('Jupiter')).toBeVisible();
});
