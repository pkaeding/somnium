import { expect, test } from './helpers';

test('Other people’s skies: each has its own figures and place, and the same stars can be compared', async ({ sky, page }) => {
  await sky.open();
  await sky.load('cultures');
  await expect(sky.label('The Chief’s Fishline')).toBeVisible();
  await expect(sky.read('where')).toContainText('Honolulu');
  await page.selectOption('#ctl-who', { label: 'Sámi' });
  await expect(sky.label('Sarva the Elk')).toBeVisible({ timeout: 20_000 });
  await expect(sky.read('where')).toContainText('Jokkmokk');
  await page.selectOption('#ctl-pattern', { label: 'The Big Dipper' });
  await expect(sky.read('as-tukano')).toContainText('Snake');
  await expect(sky.read('as-maori')).toContainText('Nothing in this record');
  await expect(sky.label('Favdna’s Bow and Arrow')).toBeVisible({ timeout: 20_000 });
  // The modern figures come back afterwards.
  await sky.load('night-sky');
  expect(await page.evaluate(() => [window.__somnium.engine.constellations.object.geometry.getAttribute('position').count > 1000, window.__somnium.engine.marks.marks.length])).toEqual([true, 0]);
});
