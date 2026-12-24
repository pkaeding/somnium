import { expect, test } from './helpers';

test('Could we reach the stars: young on board, ages at home, and slow craft', async ({ sky, page }) => {
  await sky.open();
  await sky.load('could-we-reach-the-stars');
  await expect(sky.read('ship')).toContainText('3.5 years');
  await page.locator('#ctl-goal').selectOption('andromeda');
  await expect(sky.read('ship')).toContainText('29 years');
  await expect(sky.read('earth')).toContainText('2.5 million');
  await expect(sky.read('fuel')).toContainText('over a trillion');
  await sky.load('could-we-reach-the-stars', 'race');
  await expect(sky.read('times')).toContainText('Voyager 1: 75,000 years');
  await expect(sky.label('Voyager 1')).toBeVisible();
});
