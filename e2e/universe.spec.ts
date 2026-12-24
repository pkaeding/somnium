import { expect, test } from './helpers';

test('kinds of galaxy: change one into another, and lay them out on the fork', async ({ sky, page }) => {
  await sky.open();
  await sky.load('kinds-of-galaxies');
  await sky.settle();
  expect(await sky.litShare()).toBeGreaterThan(0.01);
  await page.locator('#ctl-kind').selectOption('barred');
  await expect(page.locator('#ctl-note')).toContainText('so does our Milky Way');
  await page.getByRole('button', { name: 'The tuning fork' }).click();
  await sky.frames(3);
  await sky.settle();
  await expect(sky.label('^SBb$')).toBeVisible();
  await expect(sky.label('^E0$')).toBeVisible();
});

test('how big is everything: from the Earth to the edge of sight', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-big-is-the-universe');
  await sky.settle();
  await sky.slide('log', 3.81);
  await expect(page.locator('#ctl-name')).toContainText('The Earth');
  await sky.slide('log', 17.7);
  await expect(sky.label('The Milky Way')).toBeVisible();
  await sky.slide('log', 23.64);
  await expect(page.locator('#ctl-name')).toContainText('All that we can see, 93 billion light-years');
  expect(await sky.litShare()).toBeGreaterThan(0.02);
});

test('first few minutes: too hot, then helium', async ({ sky, page }) => {
  await sky.open();
  await sky.load('first-three-minutes');
  await sky.settle();
  await sky.slide('t', 1);
  await expect(page.locator('#ctl-helium')).toContainText('0%');
  await sky.slide('t', 3);
  await expect(page.locator('#ctl-helium')).toContainText(/2[3-5]%/);
  await expect(page.locator('#ctl-what')).toContainText('over');
});

test('recipe of everything: mostly dark energy now, hardly any at the first light', async ({ sky, page }) => {
  await sky.open();
  await sky.load('what-the-universe-is-made-of');
  await sky.settle();
  await expect(page.locator('#ctl-push')).toContainText('68%');
  await expect(page.locator('#ctl-now')).toContainText('Speeding up');
  const now = await sky.litShare();
  await sky.slide('age', -3.03);
  await expect(page.locator('#ctl-push')).toContainText('next to nothing');
  await expect(page.locator('#ctl-now')).toContainText('Slowing down');
  expect(await sky.litShare()).toBeLessThan(now);
});
