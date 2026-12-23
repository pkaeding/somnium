import { expect, test } from './helpers';

test('The lengthening day: slide back, compare planets, and see the clue from Babylon', async ({ sky, page }) => {
  await sky.open();
  await sky.load('day-length');
  await sky.slide('ago', 0);
  await expect(sky.read('day')).toHaveText('24 h 00 min');
  await page.locator('#ctl-jump-dino').click();
  await expect(sky.read('day')).toHaveText(/^23 h 3\d min$/);
  await sky.slide('ago', 2460);
  await expect(sky.read('year')).toContainText('519');
  await expect(sky.label('Moon')).toBeVisible();
  await sky.load('day-length', 'turn');
  await expect(sky.read('one-turn')).toContainText('23 hours 56 minutes');
  await expect(page.locator('#ctl-ago')).toHaveCount(0);
  await page.locator('#ctl-who').selectOption('mercury');
  await expect(sky.read('one-day')).toContainText('176 Earth days');
  await expect(sky.read('one-year')).toContainText('longer than the year');
  await sky.slide('along', 0.5);
  await expect(page.locator('#controls')).toContainText('midnight at the marker');
  await sky.load('day-length', 'babylon');
  await expect(sky.label('Babylon, where it was seen')).toBeVisible();
  await expect(sky.read('leap')).toContainText('27 single seconds');
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.stage.object.visible)).toBe(false);
});
