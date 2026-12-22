import { expect, test } from './helpers';

test('Falling into a black hole: past the edge, looking back, and never seen to cross from afar', async ({ sky, page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await sky.open();
  await sky.load('black-hole');
  await sky.slide('near', 0.2);
  await expect(sky.read('state')).toContainText('could still take you home');
  await sky.slide('near', 0.75);
  await expect(sky.read('state')).toContainText('Past the edge');
  await expect(sky.read('left')).toContainText('seconds to the middle');
  // Black ahead, stars behind.
  const ahead = await sky.litShare();
  await sky.slide('turn', 180);
  await sky.settle();
  expect(await sky.litShare()).toBeGreaterThan(ahead * 0.5 + 0.01);
  await page.selectOption('#ctl-hole', { label: 'Left by a dead star: 10 Suns' });
  await expect(sky.read('tear')).toContainText('times farther than the edge');
  await sky.load('black-hole', 'afar');
  await expect(sky.label('Your friend')).toBeVisible();
  await expect(page.locator('#chart')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.blackHoles.falling, window.__somnium.engine.blackHoles.turn])).toEqual([false, 0]);
});
