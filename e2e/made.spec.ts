import { expect, test } from './helpers';

test('What you are made of: dots gather, elements light up, bars are drawn', async ({ sky, page }) => {
  await sky.open();
  await sky.load('made-of');
  await expect(sky.label('Exploding heavy stars \\d+%')).toBeVisible();
  await sky.slide('gather', 1);
  await expect(sky.read('have')).toContainText('70 kg');
  await page.selectOption('#ctl-element', { label: 'Iron' });
  await expect(sky.read('from')).toContainText('Exploding white dwarfs: 60%');
  await page.selectOption('#ctl-element', { label: 'Iodine' });
  await expect(sky.read('dots')).toContainText('Too little');
  await page.selectOption('#ctl-element', { label: 'Hydrogen' });
  await page.selectOption('#ctl-by', 'atoms');
  await expect(sky.read('have')).toContainText('63%');
  await sky.load('made-of', 'you');
  expect(await sky.litShare()).toBeGreaterThan(0.005);
  await sky.load('made-of', 'bars');
  await expect(page.locator('#chart')).toBeVisible();
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.made.object.visible, window.__somnium.engine.life.object.visible])).toEqual([false, false]);
});
