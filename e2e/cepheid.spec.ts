import { expect, test } from './helpers';

test('Stars that beat time: slower is brighter, and the right beat gives Andromeda’s distance', async ({ sky, page }) => {
  await sky.open();
  await sky.load('stars-that-beat');
  await expect(sky.read('true')).toContainText('2,000 Suns');
  await sky.slide('days', 40);
  await expect(sky.read('true')).toContainText('14,000 Suns');
  await sky.load('stars-that-beat', 'find');
  await expect(sky.read('fit')).toContainText('No,');
  await sky.slide('guess', 31.4);
  await expect(sky.read('fit')).toContainText('Yes!');
  await expect(sky.read('far')).toContainText('2.7 million');
  await expect(page.locator('#chart canvas')).toHaveAttribute('aria-label', /one clean curve/);
});
