import { expect, test } from './helpers';

test('Northern lights: the ring widens with activity and reaches different cities', async ({ sky, page }) => {
  await sky.open();
  await sky.load('aurora', 'space');
  await expect(sky.read('ring')).toContainText('64° magnetic latitude');
  const quiet = await sky.litShare();
  await sky.slide('kp', 9);
  await expect(sky.read('ring')).toContainText('48° magnetic latitude');
  await page.waitForFunction(() => window.__somnium.engine.aurora.kp === 9, null, { timeout: 60_000 });
  expect(await sky.litShare()).toBeGreaterThan(quiet);
  await expect(sky.read('near')).toContainText('Madrid is too far');
  await page.locator('#place').selectOption({ label: 'London' });
  await expect(sky.read('near')).toContainText('low in the north from about level 5');
  await page.locator('#place').selectOption({ label: 'Sydney' });
  await expect(sky.read('near')).toContainText(/southern lights show low in the south|too far/);
});

test('Northern lights: green overhead in Tromsø, and gone with the scene', async ({ sky, page }) => {
  await sky.open();
  await sky.load('aurora');
  const withLights = await sky.litShare();
  await page.evaluate(() => { window.__somnium.engine.aurora.visible = false; });
  await page.waitForTimeout(400);
  expect(withLights).toBeGreaterThan((await sky.litShare()) + 0.05);
  await sky.load('aurora');
  await page.locator('#ctl-eyes').click();
  expect(await page.evaluate(() => window.__somnium.engine.aurora.eyes)).toBe(true);
  await sky.load('night-sky');
  expect(await page.evaluate(() => window.__somnium.engine.aurora.visible)).toBe(false);
});
