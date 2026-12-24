import { expect, test } from './helpers';

test('Ghosts from the Sun: through you by day and by night, and one caught', async ({ sky, page }) => {
  await sky.open();
  await sky.load('ghost-particles');
  await expect(sky.read('count')).toContainText('billion');
  await page.locator('#ctl-side').selectOption('night');
  await expect(sky.read('count')).toContainText('the whole Earth was in the way');
  await sky.load('ghost-particles', 'catch');
  await expect(sky.read('hits')).toContainText(/[1-9]/, { timeout: 25000 });
});
