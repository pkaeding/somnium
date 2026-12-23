import { expect, test } from './helpers';

test('Dark matter: a galaxy flies apart without it, holds with it, and a crash gives it away', async ({ sky }) => {
  await sky.open();
  await sky.load('dark-matter');
  await expect(sky.read('fit')).toContainText('No.');
  await expect(sky.read('state')).toContainText('flies apart', { timeout: 20_000 });
  await sky.slide('dark', 1);
  await expect(sky.read('fit')).toContainText('Yes');
  await expect(sky.read('state')).toContainText('holds together', { timeout: 20_000 });
  await sky.load('dark-matter', 'halo');
  await expect(sky.label('Dark matter')).toBeVisible();
  await sky.load('dark-matter', 'crash');
  await sky.slide('time', -0.8);
  await expect(sky.read('story')).toContainText('fall together');
  await sky.slide('time', 1);
  await expect(sky.read('story')).toContainText('left behind');
  await expect(sky.label('Hot gas')).toBeVisible();
});
