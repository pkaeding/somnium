import { expect, test } from './helpers';

test('Spinning stars: flashes only in the beam, a sound from a click, and the Voyager map', async ({ sky, page }) => {
  await sky.open();
  await sky.load('pulsars');
  await expect(sky.read('spin')).toContainText('1.34 seconds');
  await expect(sky.read('flash')).toContainText('One flash every turn');
  await sky.slide('seen', 85);
  await expect(sky.read('flash')).toContainText('always miss us');
  await page.locator('#ctl-star').selectOption('fast');
  await expect(sky.read('spin')).toContainText('716 times a second');
  await expect(sky.read('truth')).toContainText('too slow');
  await page.getByRole('button', { name: 'Listen' }).click();
  await expect(page.locator('#toast')).toContainText('run together into a note');
  await sky.load('pulsars', 'map');
  await expect(sky.label('The Sun')).toBeVisible();
  await expect(sky.read('date')).toContainText('33.13');
  await page.locator('#ctl-beacon').selectOption('Vela');
  await expect(sky.read('means')).toContainText('0.089218748');
  await expect(sky.read('code')).toHaveText(/^[|–]{20,}$/);
});
