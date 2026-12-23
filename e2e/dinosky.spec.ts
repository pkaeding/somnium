import { expect, test } from './helpers';

test('The dinosaurs’ sky: other stars, a shorter day, and our way round the galaxy', async ({ sky, page }) => {
  await sky.open();
  await sky.load('dinosaur-sky');
  await expect(sky.label('The Moon')).toBeVisible();
  await expect(sky.read('era')).toContainText('Jurassic');
  await page.getByRole('button', { name: 'Tyrannosaurus' }).click();
  await expect(sky.read('day')).toContainText('372 to the year');
  await expect(sky.read('stars')).toContainText(/Not yet born:.*Betelgeuse/);
  await expect.poll(() => page.evaluate(() => window.__somnium.engine.marks.marks.length)).toBeGreaterThan(1000);
  await page.getByRole('button', { name: 'Today' }).click();
  await expect(sky.read('stars')).toContainText('All there');
  await expect.poll(() => page.evaluate(() => window.__somnium.engine.marks.marks.length)).toBeGreaterThan(2000);
  await sky.load('dinosaur-sky', 'galaxy');
  await sky.slide('ago', 225);
  await expect(sky.read('turn')).toContainText('one lap ago');
  await sky.slide('ago', 100);
  await expect(sky.label('The Sun, 100 million years ago')).toBeVisible();
});
