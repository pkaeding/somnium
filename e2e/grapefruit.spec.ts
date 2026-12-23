import { expect, test } from './helpers';

test('A light-year: walk past the planets, then see the model round your own city', async ({ sky, page }) => {
  await sky.open();
  await sky.load('light-year');
  await expect(sky.label('You')).toBeVisible();
  await page.locator('#ctl-stop').selectOption('earth');
  await sky.settle();
  await expect(sky.read('far')).toContainText('12.9 m');
  await expect(sky.read('light')).toContainText('8 minutes');
  await expect(sky.label('The Moon')).toBeVisible();
  await page.locator('#ctl-stop').selectOption('voyager');
  await expect(sky.read('say')).toContainText('one light-day');
  await sky.load('light-year', 'map');
  await expect(sky.label('The Sun, in Madrid')).toBeVisible();
  await sky.slide('years', 1);
  await expect(sky.read('reach')).toContainText('not reached any star');
  await sky.slide('years', 9);
  await expect(sky.read('reach')).toContainText('passed Sirius');
  await page.locator('#place').selectOption({ label: 'Tokyo' });
  await sky.frames(3); // The flight starts on the next frame. Before that everything still looks settled.
  await sky.settle();
  await expect(sky.label('The Sun, in Tokyo')).toBeVisible();
});
