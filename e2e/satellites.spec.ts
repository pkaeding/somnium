import { expect, test } from './helpers';

test('Satellites: the Space Station passes over in a dark sky, lit by the Sun', async ({ sky, page }) => {
  await sky.open();
  await sky.load('satellites');
  await expect(sky.read('next')).toContainText(/Look (north|south|east|west)/);
  await expect(sky.label('Space Station(, in Earth’s shadow)?')).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#rate-label')).toHaveText('8× real time');
  const first = await sky.read('next').textContent();
  await page.locator('#ctl-jump-later').click();
  await expect(sky.read('next')).not.toHaveText(first!);
  // Taking hold of the view stops it being steered.
  await page.waitForTimeout(3000);
  await page.mouse.move(520, 300);
  await page.mouse.down();
  await page.mouse.move(420, 260, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#ctl-follow')).not.toBeChecked();
});

test('Satellites: from space, the high ring, and gone in other scenes', async ({ sky, page }) => {
  await sky.open();
  await sky.load('satellites', 'space');
  await expect(sky.read('now')).toContainText(/4\d\d km up/);
  await sky.load('satellites', 'high');
  await expect(sky.label('GPS, 20,200 km up')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => window.__somnium.engine.satellites.visible)).toBe(false);
});
