import { expect, test } from './helpers';

test('Parallax: the star sways by the amount shown, and not at all in reality', async ({ sky, page }) => {
  await sky.open();
  await sky.load('parallax');
  const at = async () => (await sky.label('Sirius').first().boundingBox())!;
  const swing = async () => {
    await sky.slide('day', 10);
    const a = await at();
    await sky.slide('day', 192);
    const b = await at();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  await expect(page.locator('#scale-badge')).toContainText('Swaying of the stars ×20,000');
  expect(await swing()).toBeGreaterThan(30);
  await sky.slide('sway', 0);
  expect(await swing()).toBeLessThan(2);
  await expect(sky.read('far')).toContainText('8.6');
  await sky.load('parallax', 'space');
  await expect(sky.read('scale')).toContainText('times too close');
  await expect(sky.label('Sirius')).toBeVisible();
});
