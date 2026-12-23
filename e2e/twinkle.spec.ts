import { expect, test } from './helpers';

test('Why stars twinkle: low and high, and three ways to a sharp picture', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-stars-twinkle');
  await expect(sky.label('Sirius')).toBeVisible();
  await expect(sky.read('air')).toContainText('4.7 times');
  await sky.slide('alt', 50);
  await expect(sky.read('air')).toContainText('1.3 times');
  await page.locator('#ctl-steady').click();
  await expect.poll(() => page.evaluate(() => window.__somnium.engine.stars.twinkle)).toBe(0);
  await sky.load('why-stars-twinkle', 'scope');
  await expect(sky.read('sharp')).toContainText('18 times finer');
  await expect(sky.read('why')).toContainText('swarm');
  await page.locator('#ctl-mirror').selectOption('0.1');
  await expect(sky.read('why')).toContainText('stays whole');
  await page.locator('#ctl-help').selectOption('bend');
  await expect(sky.read('why')).toContainText('laser');
  await page.locator('#ctl-help').selectOption('space');
  await expect(sky.read('why')).toContainText('No air');
  await sky.frames(5);
  expect(await sky.litShare()).toBeGreaterThan(0.01);
});
