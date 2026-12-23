import { expect, test } from './helpers';

test('Why the night is dark: seeing farther fills the sky with light, and our own sky stays dark', async ({ sky }) => {
  await sky.open();
  await sky.load('dark-night');
  await sky.slide('steps', 5);
  await expect(sky.read('share')).toContainText('37%');
  const few = await sky.litShare();
  await sky.slide('steps', 45);
  await expect(sky.read('share')).toContainText('no night left');
  const all = await sky.litShare();
  expect(all).toBeGreaterThan(0.9);
  expect(all).toBeGreaterThan(few * 1.5);
  await sky.load('dark-night', 'ours');
  await expect(sky.read('far')).toContainText('trillion times');
  expect(await sky.litShare()).toBeLessThan(0.3);
});
