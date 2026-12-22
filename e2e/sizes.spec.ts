import { expect, test } from './helpers';

test('Sizes: step up from Earth, slide to the biggest, and leave no trace', async ({ sky, page }) => {
  await sky.open();
  await sky.load('sizes');
  await expect(sky.label('Earth')).toBeVisible();
  await expect(sky.label('Sirius B')).toBeVisible();
  await page.locator('#ctl-step-bigger').click();
  await expect(sky.read('width')).toContainText('Earths side by side', { timeout: 60_000 });
  await expect(sky.label('Neptune')).toBeVisible();
  await sky.slide('size', 17);
  await expect(sky.read('text')).toContainText('6.5 billion Suns');
  await expect(sky.label('M87\\*')).toBeVisible();
  await expect(sky.label('Earth')).toBeHidden();
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.lineup.object.visible)).toBe(false);
});

test('Sizes: a link opens at the right place in the row', async ({ sky, page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await sky.open();
  await sky.load('sizes', 'betelgeuse');
  await page.locator('#share').click();
  await expect(page.locator('#toast')).toContainText('copied');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto('about:blank');
  await page.goto(url);
  await expect(sky.read('text')).toContainText('red shoulder', { timeout: 60_000 });
  await expect(sky.label('Betelgeuse')).toBeVisible();
});

test('search finds stars with planets', async ({ sky, page }) => {
  await sky.open();
  await page.locator('#search').fill('trappist');
  await expect(page.locator('#hits li').first()).toContainText('star with planets');
  await page.locator('#search').press('Enter');
  await sky.settle();
  await expect(page.locator('#info-name')).toContainText('TRAPPIST-1');
  expect(await sky.litShare()).toBeGreaterThan(0.01);
});
