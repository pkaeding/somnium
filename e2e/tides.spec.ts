import { expect, test } from './helpers';

test('Tides: spring beats neap, and with nothing pulling the sea lies flat', async ({ sky, page }) => {
  const range = async () => parseFloat((await sky.read('range').textContent())!.match(/(\d+) cm/)![1]!);
  await sky.open();
  await sky.load('tides');
  await expect(sky.label('to the Moon')).toBeVisible();
  await expect(sky.label('to the Sun')).toBeVisible();
  await expect(sky.read('scale')).toContainText('million times too tall');
  await page.locator('#ctl-jump-spring').click();
  await expect(sky.read('phase')).toContainText('Full moon');
  const spring = await range();
  await page.locator('#ctl-jump-neap').click();
  await expect(sky.read('phase')).toContainText('First quarter');
  expect(spring).toBeGreaterThan((await range()) * 1.2);
  await page.locator('#ctl-moon').uncheck();
  await page.locator('#ctl-sun').uncheck();
  await expect(sky.read('here')).toContainText('no tide');
  await expect(sky.label('to the Moon')).toBeHidden();
});
