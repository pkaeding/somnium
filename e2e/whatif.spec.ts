import { expect, test } from './helpers';

test('If the sky were different: Jupiter fills it, rings arch over, and all is put back afterwards', async ({ sky, page }) => {
  await sky.open();
  await sky.load('what-if');
  await expect(sky.read('wide')).toContainText('40 times');
  const faintest = () => page.evaluate(() => window.__somnium.engine.options.limitMag);
  expect(await sky.litShare()).toBeGreaterThan(0.03);
  // So much light that the stars are lost in it.
  expect(await faintest()).toBeLessThan(1);
  await page.locator('#ctl-swap').selectOption('moon');
  await sky.frames(4);
  await expect(sky.read('tides')).toHaveText('As now');
  expect(await faintest()).toBeGreaterThan(3.5);
  await sky.load('what-if', 'rings');
  await expect(page.locator('#ctl-rings')).toBeChecked();
  await expect(sky.read('arch')).toContainText('degrees up the sky');
  await page.locator('#place').selectOption({ label: 'North Pole' });
  await expect(sky.read('arch')).toContainText('they never rise');
  await page.locator('#ctl-another').check();
  await sky.load('night-sky');
  expect(await page.evaluate(() => { const e = window.__somnium.engine; return [e.whatIf.object.visible, e.options.only]; })).toEqual([false, null]);
});
