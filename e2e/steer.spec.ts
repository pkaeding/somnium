import { expect, test } from './helpers';

test('Finding your way in space: name the stars, then time an echo', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-spacecraft-steer');
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'Look them up' }).click();
    await expect(sky.read('found')).toContainText('only this one fits');
    await page.getByRole('button', { name: 'Tumble somewhere else' }).click();
    await expect(sky.read('found')).toContainText('Do you know');
  }
  await sky.load('how-spacecraft-steer', 'echo');
  await expect(sky.read('time')).toContainText('minutes');
  await page.locator('#ctl-who').selectOption('v1');
  await expect(sky.read('time')).toContainText('hours');
  await expect(sky.label('Earth')).toBeVisible();
});
