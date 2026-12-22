import { expect, test } from './helpers';

test('Ripples in space: the pair meets and rings, can be changed and heard, and the real signal is shown', async ({ sky, page }) => {
  await sky.open();
  await sky.load('ripples');
  expect(await sky.litShare()).toBeGreaterThan(0.05);
  await sky.slide('along', 0.1);
  await expect(sky.read('state')).toContainText('km apart');
  await sky.slide('along', 0.95);
  await expect(sky.read('state')).toContainText('One hole');
  await expect(sky.read('lost')).toContainText('2015');
  const note = async () => Number.parseFloat((await sky.read('note').textContent())!);
  const deep = await note();
  await sky.slide('a', 10);
  await sky.slide('b', 10);
  await expect(sky.read('lost')).not.toContainText('2015');
  expect(await note()).toBeGreaterThan(deep * 2);
  await page.locator('#ctl-listen-yours').click();
  await page.locator('#ctl-back-first').click();
  await expect(sky.read('lost')).toContainText('2015');
  await sky.load('ripples', 'earth');
  await expect(page.locator('#chart')).toBeVisible();
  await page.locator('#ctl-listen-real').click();
  await expect(sky.read('state')).toContainText('Space at Earth');
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.ripples.object.visible)).toBe(false);
});
