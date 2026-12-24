import { expect, test } from './helpers';

test('Where gold comes from: two stars run together, and a cube to compare', async ({ sky }) => {
  await sky.open();
  await sky.load('where-gold-comes-from');
  await sky.slide('k', -1);
  await expect(sky.read('now')).toContainText('12 times a second');
  await sky.slide('k', 1);
  await expect(sky.read('now')).toContainText('cooling to red');
  await expect(sky.label('Fresh gold, and much else')).toBeVisible();
  await sky.load('where-gold-comes-from', 'cube');
  await expect(sky.read('cube')).toContainText('22 metres high');
  await expect(sky.label('You')).toBeVisible();
});
