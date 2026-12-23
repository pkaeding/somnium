import { expect, test } from './helpers';

test('How many neighbours: from a crowded galaxy to nobody', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-many-neighbours');
  await expect(sky.read('count')).toContainText('About 6');
  await expect(sky.read('talk')).toContainText('No. A question');
  await page.getByRole('button', { name: 'Hopeful' }).click();
  await expect(sky.read('count')).toContainText('About 100,000');
  await expect(sky.read('talk')).toContainText('Yes, slowly');
  const marks = () => page.evaluate(() => (window as any).__somnium.engine.marks.marks.length);
  await expect.poll(marks).toBe(901);
  await page.getByRole('button', { name: 'Lonely' }).click();
  await expect(sky.read('count')).toContainText('Probably none');
  await expect.poll(marks).toBe(1);
  await sky.load('how-many-neighbours', 'near');
  await expect(sky.label('Us')).toBeVisible();
});
