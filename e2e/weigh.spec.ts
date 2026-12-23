import { expect, test } from './helpers';

test('Weighing worlds: guess Jupiter, solve it, and weigh something invisible', async ({ sky, page }) => {
  await sky.open();
  await sky.load('weigh-a-planet');
  await expect(sky.read('verdict')).toContainText('Too light');
  await sky.slide('guess', 4);
  await expect(sky.read('verdict')).toContainText('Too heavy');
  await page.getByRole('button', { name: 'Work it out' }).click();
  await expect(sky.read('verdict')).toContainText('Yes');
  await expect(sky.read('verdict')).toContainText(/31[78] Earths/);
  await page.locator('#ctl-which').selectOption('mars');
  await expect(sky.read('measure')).toContainText('Phobos');
  await sky.load('weigh-a-planet', 'sun');
  await expect(sky.read('measure')).toContainText('365 days');
  await sky.load('weigh-a-planet', 'hole');
  await expect(sky.read('mass')).toContainText('4.3 million Suns');
  await sky.slide('year', 2018.4);
  await expect(sky.read('speed')).toContainText('speed of light');
});
