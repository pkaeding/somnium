import { expect, test } from './helpers';

test('credits open from the list, name the sources, and close again', async ({ sky, page }) => {
  await sky.open();
  await page.locator('#credits-open').click();
  await expect(page.locator('#credits')).toContainText('HYG database');
  await expect(page.locator('#credits a[href*="creativecommons.org/licenses/by-sa/4.0"]').first()).toBeVisible();
  // Keys meant for the dialog must not steer the sky.
  await page.keyboard.press('h');
  await expect(page.locator('.ui-hidden')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#credits')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#menu-toggle').click();
  await page.locator('#credits-open').click();
  await expect(page.locator('#credits-close')).toBeInViewport();
  await page.locator('#credits-close').click();
  await expect(page.locator('#credits')).toBeHidden();
});
