import { expect, test } from './helpers';

test('Expanding universe: the real map loads, stretches, and looks the same from elsewhere', async ({ sky, page }) => {
  await sky.open();
  await sky.load('expansion');
  expect(await page.evaluate(() => window.__somnium.engine.expansion.map!.count)).toBeGreaterThan(40000);
  expect(await sky.litShare()).toBeGreaterThan(0.02);
  await expect(sky.label('Coma Cluster')).toBeVisible();
  await expect(sky.label('Hidden behind our own Milky Way')).toBeVisible();
  await expect(sky.read('when')).toHaveText('Today');
  await sky.slide('size', 1.4);
  await expect(sky.read('when')).toContainText('billion years from now');
  await sky.slide('size', 0.8);
  await expect(sky.read('when')).toContainText('ago');
  await page.selectOption('#ctl-stay', 'coma');
  await expect(sky.read('speeds')).toContainText('Milky Way');
  await sky.settle();
  await expect(sky.label('Milky Way')).toBeVisible();
});

test('Expanding universe: the evidence is drawn, and nothing is left behind', async ({ sky, page }) => {
  await sky.open();
  await sky.load('expansion', 'proof');
  await expect(page.locator('#chart')).toBeVisible();
  await expect(sky.read('rate')).toContainText('22 km/s');
  await sky.load('night-sky');
  await expect(page.locator('#chart')).toBeHidden();
  expect(await page.evaluate(() => [window.__somnium.engine.expansion.visible, window.__somnium.engine.maxDist])).toEqual([false, 4e11]);
});
