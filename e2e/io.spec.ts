import { expect, test } from './helpers';

test('Why Io erupts: the beat keeps it hot, and alone it cools', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-io-erupts');
  await expect(sky.label('Ganymede')).toBeVisible();
  await expect(sky.read('heat')).toContainText('As it is today');
  await expect(sky.read('meet')).toContainText('Lined up now', { timeout: 20_000 });
  await page.locator('#ctl-alone').click();
  await expect(sky.read('heat')).toContainText('die out', { timeout: 20_000 });
  await sky.load('why-io-erupts', 'squeeze');
  await sky.slide('oval', 1.5);
  await expect.poll(() => page.evaluate(() => window.__somnium.engine.stage.balls[0]?.id)).toBe('io');
});
