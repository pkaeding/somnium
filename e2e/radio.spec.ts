import { expect, test } from './helpers';

test('Is anybody out there: the bubble grows past worlds, letters travel, and the galaxy dwarfs it all', async ({ sky, page }) => {
  await sky.open();
  await sky.load('radio');
  await sky.slide('year', 1932);
  await expect(sky.read('far')).toHaveText('Not sent yet');
  await sky.slide('year', 1950);
  await expect(sky.read('worlds')).toContainText('of 16 systems reached');
  await sky.slide('year', 1960);
  await expect(sky.label('Wolf 1061 c')).toBeVisible();
  await sky.load('radio', 'letters');
  await sky.slide('year', 2002);
  await expect(sky.label('Altair: arrived 2000')).toBeVisible();
  await expect(sky.read('mail')).toContainText('1 arrived');
  await sky.load('radio', 'galaxy');
  await expect(sky.label('Everything we have ever sent is inside this ring')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => window.__somnium.engine.marks.object.visible)).toBe(false);
});
