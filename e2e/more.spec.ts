import { expect, test } from './helpers';

test('every card ends with words to know and links that open elsewhere', async ({ sky, page }) => {
  await sky.open();
  await sky.load('chicxulub');
  await expect(page.locator('#answer')).toContainText('Chicxulub');
  await expect(page.locator('#words dt').first()).toHaveText('Chicxulub crater');
  const link = page.locator('#links a', { hasText: 'Alvarez hypothesis' });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toHaveAttribute('href', 'https://en.wikipedia.org/wiki/Alvarez_hypothesis');
  await expect(link).toHaveAttribute('target', '_blank');
  await sky.load('orbital-planes');
  await expect(page.locator('#answer')).toContainText('invariable plane');
  await expect(page.locator('#words')).toContainText('Inclination');
  await expect(page.locator('#words')).not.toContainText('Chicxulub');
  // Nothing in the card runs out of its side.
  expect(await page.locator('#card').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('the search box finds a question by a word from its list', async ({ sky, page }) => {
  await sky.open();
  await page.locator('#search').fill('syzygy');
  await expect(page.locator('#hits li').first()).toContainText('Solar eclipse');
});
