import { expect, test } from './helpers';

test('Sailing by the stars: the pole star climbs, the Cross fits its own gap at Hawaiʻi, and stars rise into houses', async ({ sky, page }) => {
  await sky.open();
  await sky.load('star-sailing');
  await sky.slide('day', 0);
  await expect(sky.read('clue')).toContainText('Below the horizon');
  await sky.slide('day', 14);
  await expect(sky.read('clue')).toContainText('about 10° north');
  await expect(sky.label('Pole star, 10° up')).toBeVisible();
  await sky.load('star-sailing', 'cross');
  await sky.slide('day', 20);
  await expect(sky.read('clue')).toContainText('level with Hawaiʻi');
  await sky.load('star-sailing', 'above');
  await sky.slide('day', 18.4);
  await expect(sky.read('clue')).toContainText('Straight overhead');
  await sky.load('star-sailing', 'compass');
  await expect(sky.label('Hikina')).toBeVisible();
  await expect(page.locator('#chart')).toBeHidden();
  await page.locator('#ctl-face').selectOption('270');
  await sky.settle();
  await expect(sky.label('Komohana')).toBeVisible();
});
