import { expect, test } from './helpers';

test('Moon origin: the crash plays, stops, and is drawn', async ({ sky, page }) => {
  await sky.open();
  await sky.load('moon-origin');
  const hour = () => page.evaluate(() => window.__somnium.engine.impact.hour);
  await expect.poll(hour, { timeout: 20_000 }).toBeGreaterThan(0.02);
  await sky.slide('hour', 0.7);
  await expect(sky.read('stage')).toContainText('They hit');
  const stopped = await hour();
  await sky.frames(4);
  expect(await hour()).toBe(stopped);
  expect(await sky.litShare()).toBeGreaterThan(0.01);
  await sky.slide('hour', 20);
  await expect(sky.read('stage')).toContainText('disc');
});

test('Moon origin: the young Moon is huge, days are short, and it all goes away', async ({ sky, page }) => {
  await sky.open();
  await sky.load('moon-origin', 'sky');
  const scale = () => page.evaluate(() => window.__somnium.engine.options.moonScale);
  expect(await scale()).toBeGreaterThan(18);
  await expect(sky.read('then')).toContainText('A day lasts 5 hours');
  await sky.slide('far', 384400);
  expect(await scale()).toBeCloseTo(1, 2);
  await expect(sky.read('then')).toContainText('A day lasts 24 hours');
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.impact.visible, window.__somnium.engine.options.moonScale])).toEqual([false, 1]);
});
