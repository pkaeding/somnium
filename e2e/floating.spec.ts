import { expect, test } from './helpers';

test('Why astronauts float: land, go round, or leave, and an aeroplane that falls', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-astronauts-float');
  await expect(sky.read('fate')).toContainText('Comes down');
  await expect(sky.label('Lands here')).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Just fast enough' }).click();
  await expect(sky.read('fate')).toContainText('every 92 minutes');
  await expect(sky.read('pull')).toContainText('89%');
  await sky.slide('speed', 11.5);
  await expect(sky.read('fate')).toContainText('Never comes back');
  await sky.load('why-astronauts-float', 'plane');
  await expect(sky.read('now')).toContainText('Everyone floats', { timeout: 20000 });
});
