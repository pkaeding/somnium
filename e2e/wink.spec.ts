import { expect, test } from './helpers';

test('The star that winks: an eclipse, no eclipse from above, and where to find it', async ({ sky }) => {
  await sky.open('', true);
  await sky.load('the-star-that-winks');
  await sky.slide('phase', 0.25);
  await expect(sky.read('now')).toContainText('Both in full view');
  // The sky behind the pair stays dark.
  expect(await sky.litShare()).toBeLessThan(0.5);
  await sky.slide('phase', 0);
  await expect(sky.read('now')).toContainText('The dim one is in front');
  await expect(sky.read('dip')).toContainText('10 hours');
  await sky.slide('tilt', 33);
  await expect(sky.read('dip')).toContainText('There is none');
  await sky.load('the-star-that-winks', 'sky');
  await expect(sky.label('The winking star')).toBeVisible();
});
