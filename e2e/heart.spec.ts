import { expect, test } from './helpers';

test('The middle of the Galaxy: every star weighs it the same, and S2 shaves past', async ({ sky, page }) => {
  await sky.open();
  await sky.load('middle-of-the-galaxy');
  await expect(sky.read('weigh')).toContainText('4.3 million Suns');
  await page.locator('#ctl-star').selectOption('S13');
  await expect(sky.read('weigh')).toContainText(/S13 says 4\.\d million Suns/);
  await expect(sky.label('S13')).toBeVisible();
  await sky.load('middle-of-the-galaxy', 'near');
  await sky.slide('year', 2018.4);
  await expect(sky.read('far')).toContainText('120 times');
  await expect(sky.read('speed')).toContainText('of the speed of light');
});
