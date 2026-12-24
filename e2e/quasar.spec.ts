import { expect, test } from './helpers';

test('What is a quasar: feed it, overfeed it, and find one', async ({ sky }) => {
  await sky.open();
  await sky.load('what-is-a-quasar');
  await expect(sky.read('light')).toContainText('4 trillion Suns');
  await expect(sky.read('full')).toContainText('Yes');
  await sky.slide('weight', 7);
  await expect(sky.read('full')).toContainText('No.');
  await sky.load('what-is-a-quasar', 'sky');
  await expect(sky.label('3C 273')).toBeVisible();
});
