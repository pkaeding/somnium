import { expect, test } from './helpers';

const fov = () => window.__cosmos.engine.view.mode === 'surface' ? window.__cosmos.engine.view.fov : 0;

test('Telescope: each instrument narrows the view and gathers more light', async ({ sky, page }) => {
  await sky.open();
  await sky.load('telescope');
  await expect(page.locator('#eyepiece')).toBeVisible();
  await expect(sky.read('light')).toContainText('100 times');
  await expect(sky.read('size')).toContainText('With its rings');
  const small = await page.evaluate(fov);
  await page.selectOption('#ctl-tool', 'big');
  await expect(sky.read('light')).toContainText('820 times');
  await expect.poll(() => page.evaluate(fov)).toBeLessThan(small / 2);
  await page.selectOption('#ctl-tool', 'eyes');
  await expect(page.locator('#eyepiece')).toBeHidden();
  await expect(sky.read('light')).toContainText('As much as your eye');
});

test('Telescope: Orion is too wide for high power and well placed in December', async ({ sky, page }) => {
  await sky.open();
  await sky.load('telescope');
  await page.selectOption('#ctl-target', 'orion');
  await expect(sky.read('size')).toContainText('Too wide to fit');
  await expect(sky.read('tonight')).toContainText('in the south');
  await expect(page.locator('canvas')).toHaveCSS('filter', /grayscale/);
  await page.locator('#ctl-eyes').click();
  await expect(page.locator('canvas')).toHaveCSS('filter', 'none');
  await page.click('#views button[data-view="find"]');
  await expect(page.locator('#eyepiece')).toBeHidden();
});

test('Telescope: nothing of it is left behind in the next scene', async ({ sky, page }) => {
  await sky.open();
  await sky.load('telescope');
  await page.selectOption('#ctl-target', 'pleiades');
  await sky.load('night-sky');
  await expect(page.locator('#eyepiece')).toBeHidden();
  await expect(page.locator('canvas')).toHaveCSS('filter', 'none');
  expect(await page.evaluate(() => [window.__cosmos.engine.deepSky.glow, window.__cosmos.engine.options.reach])).toEqual([1, null]);
});
