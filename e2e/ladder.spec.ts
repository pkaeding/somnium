import { expect, test } from './helpers';

test('How do we know: each step gives its answer from what was measured', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-we-know');
  await expect(sky.label('Alexandria')).toBeVisible();
  await expect(sky.read('got')).toContainText('km round');
  const before = await sky.read('flat').textContent();
  await sky.slide('lat', 60);
  await expect(sky.label('Second stick')).toBeVisible();
  await expect(sky.read('flat')).not.toHaveText(before!);
  await sky.load('how-we-know', 'moon');
  await expect(page.locator('#chart')).toBeVisible();
  await expect(sky.read('where')).toHaveText('Berlin');
  await page.locator('#ctl-place').click();
  await expect(sky.read('where')).toContainText('Cape Town');
  await sky.load('how-we-know', 'sun');
  await expect(sky.read('got')).toContainText('Hornsby');
  expect(await sky.litShare()).toBeGreaterThan(0.1);
  await sky.load('how-we-know', 'light');
  await expect(sky.read('got')).toContainText('km a second');
});
