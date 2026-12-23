import { expect, test } from './helpers';

test('How stars are born: a cold cloud makes a crowd, a warm one hardly any', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-stars-are-born');
  const end = page.getByRole('button', { name: 'Skip to the end' });
  await end.click();
  await expect(sky.read('time')).toContainText(/\d+ stars/);
  await sky.slide('warm', 4);
  await end.click();
  await expect(sky.read('time')).toContainText(/no stars|1 star\b|2 stars/);
  await sky.load('how-stars-are-born', 'eagle');
  await expect(sky.read('pillars')).toContainText('1995');
});
