import { expect, test } from './helpers';

test('Asteroids: the swarm loads, a near miss is near, and size sets the harm', async ({ sky, page }) => {
  await sky.open();
  await sky.load('asteroids');
  await expect(sky.read('count')).toContainText('1,093 asteroids');
  await sky.slide('size', 1.3);
  await expect(sky.read('harm')).toContainText('Chelyabinsk');
  await sky.slide('size', 4);
  await expect(sky.read('harm')).toContainText('dinosaurs');
  await sky.slide('hours', 0);
  await sky.settle();
  await expect(sky.read('gap')).toContainText('31,600 km');
  await expect(sky.label('Apophis')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => window.__somnium.engine.asteroids.object.visible)).toBe(false);
});
