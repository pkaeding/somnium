import { expect, test } from './helpers';

test('What the Sun is doing: spots, the beat, and the inside', async ({ sky, page }) => {
  await sky.open();
  await sky.load('sun-now');
  await expect(sky.label('Earth, to scale')).toBeVisible();
  await page.getByRole('button', { name: '1958, the busiest' }).click();
  await expect(sky.read('state')).toContainText('Near its busiest');
  await page.locator('#ctl-light').selectOption('hot');
  await sky.settle();
  expect(await page.evaluate(() => (window as any).__somnium.engine.sunFace.spots.length)).toBeGreaterThan(20);
  await page.getByRole('button', { name: '2008, dead calm' }).click();
  await expect(sky.read('state')).toContainText('Quiet');
  await sky.load('sun-now', 'inside');
  await sky.slide('deep', 1);
  await expect(sky.read('heat')).toContainText('16 million');
  await expect(sky.read('zone')).toContainText('furnace');
});
