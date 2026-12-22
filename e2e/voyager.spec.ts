import { expect, test } from './helpers';

test('The way out: Voyager 1 is a light-day away, and Pioneer 10 came first', async ({ sky, page }) => {
  await sky.open();
  await sky.load('voyager');
  await expect(sky.read('far')).toHaveText('173 AU');
  await expect(sky.read('signal')).toHaveText('24.0 hours');
  await expect(sky.label('Voyager 1')).toBeVisible();
  await expect(sky.label('Voyager 2')).toBeVisible();
  await sky.slide('year', 1975);
  await expect(sky.read('far')).toContainText('Not launched until');
  await expect(sky.label('Voyager 1')).toHaveCount(0);
  await expect(sky.label('Pioneer 10')).toBeVisible();
  await page.selectOption('#ctl-craft', 'p10');
  await expect(sky.read('far')).toContainText('AU');
});

test('The way out: Jupiter speeds Voyager 2 up, Neptune slows it down', async ({ sky, page }) => {
  await sky.open();
  await sky.load('voyager', 'flyby');
  await expect(sky.read('gain')).toContainText('came out faster');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(sky.label('Voyager 2')).toBeVisible({ timeout: 15000 });
  await page.selectOption('#ctl-flyby', 'v2-neptune');
  // Hold the clock and let the camera arrive before looking for names.
  await page.evaluate(() => { window.__somnium.engine.clock.playing = false; });
  await sky.settle();
  await expect(sky.read('gain')).toContainText('came out slower');
  await expect(sky.label('Neptune')).toBeVisible();
  await sky.load('voyager', 'back');
  await expect(page.locator('#inset')).toBeVisible();
  await expect(sky.read('far')).toContainText('40.');
  await sky.load('solar-system');
  await expect(page.locator('#inset')).toBeHidden();
});
