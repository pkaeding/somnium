import { expect, test } from './helpers';

test('Our galaxy’s family: reach, families, and flying to a small galaxy', async ({ sky, page }) => {
  await sky.open();
  await sky.load('local-group');
  await expect(sky.read('count')).toContainText('73 galaxies');
  await expect(sky.label('The Milky Way \\(home\\)')).toBeVisible();
  await expect(sky.label('Andromeda Galaxy')).toBeVisible();
  await sky.slide('reach', Math.log10(1e6));
  await expect(sky.label('Andromeda Galaxy')).toBeHidden();
  await sky.load('local-group', 'theirs');
  await expect(sky.label('1 million light-years')).toBeHidden();
  await expect(sky.label('Sculptor Dwarf')).toBeHidden();
  await sky.load('local-group', 'ours');
  await sky.label('Sculptor Dwarf').click();
  await expect(page.locator('#info-name')).toHaveText('Sculptor Dwarf');
  await expect(page.locator('#info-dist')).toContainText('light-years');
  await page.evaluate(() => { const e = window.__somnium.engine; e.go(e.view, { instant: true }); });
  await sky.settle();
  await sky.frames(2);
  // Close up it is a glow, not a marker.
  expect(await sky.litShare()).toBeGreaterThan(0.01);
  await page.screenshot({ path: 'screenshots/sculptor.png' });
});

test('search finds a small galaxy and leaves the other scenes uncluttered', async ({ sky, page }) => {
  await sky.open('scene=grand-tour');
  await page.locator('#search').fill('fornax dw');
  await page.keyboard.press('Enter');
  await expect(page.locator('#info-name')).toHaveText('Fornax Dwarf');
  await page.evaluate(() => { const e = window.__somnium.engine; e.go(e.view, { instant: true }); });
  await sky.settle();
  expect(await page.evaluate(() => window.__somnium.engine.localGroup.object.visible)).toBe(true);
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.localGroup.object.visible)).toBe(false);
});
