import { expect, test } from './helpers';

test('Why stars have colours: heat one up, then find them in Orion', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-stars-have-colours');
  await expect(sky.read('patch')).toContainText('Just like the Sun');
  await page.locator('#ctl-star').selectOption('Betelgeuse');
  await expect(sky.read('colour')).toContainText('infrared');
  await page.locator('#ctl-star').selectOption('Rigel');
  await expect(sky.read('colour')).toContainText('Blue-white');
  await sky.load('why-stars-have-colours', 'orion');
  await expect(sky.label('Rigel: 11,800 °C')).toBeVisible();
  await expect(sky.label('Betelgeuse: 3,500 °C')).toBeVisible();
});
