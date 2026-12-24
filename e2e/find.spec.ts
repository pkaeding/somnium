import { expect, test } from './helpers';

test('search finds a question by a word that is not in its title', async ({ sky, page }) => {
  await sky.open();
  await page.locator('#search').fill('aliens');
  await expect(page.locator('#hits li').first()).toContainText('question');
  await page.locator('#search').fill('blood moon');
  await page.locator('#search').press('Enter');
  await sky.settle();
  await expect(page.locator('#question')).toHaveText('How does a lunar eclipse work?');
  await expect(page.locator('#hits')).toBeHidden();
});
