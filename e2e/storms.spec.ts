import { expect, test } from './helpers';

test('Solar storms: the cloud crosses, the ring widens, and the record is drawn', async ({ sky, page }) => {
  await sky.open();
  await sky.load('solar-storms');
  await sky.slide('hours', 0.5);
  await expect(sky.label('The cloud')).toBeVisible();
  await expect(sky.label('Earth')).toBeVisible();
  await page.selectOption('#ctl-storm', 'carrington');
  await expect(sky.read('trip')).toContainText('2,400 km a second');
  await sky.load('solar-storms', 'ring');
  expect(await page.evaluate(() => window.__somnium.engine.aurora.kp)).toBe(9);
  await sky.slide('mark', 2009);
  await expect(page.locator('#chart')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.storm.object.visible, window.__somnium.engine.aurora.object.visible])).toEqual([false, false]);
});
