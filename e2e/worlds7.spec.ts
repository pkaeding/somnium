import { expect, test } from './helpers';

test('pattern in the stars: real stars sort into crowds, and the near ones are a different lot', async ({ sky, page }) => {
  await sky.open();
  await sky.load('pattern-in-the-stars');
  await sky.settle();
  await sky.slide('mix', 1);
  await expect(sky.label('White dwarfs')).toBeVisible();
  const giants = async () => parseInt(await page.locator('#ctl-giants').innerText().then((t) => t.match(/(\d+) in every/)![1]!));
  expect(await giants()).toBeGreaterThan(35);
  await page.locator('#ctl-group').selectOption('near');
  expect(await giants()).toBeLessThan(5);
  await sky.slide('mix', 0);
  await expect(sky.label('White dwarfs')).toHaveCount(0);
});

test('guest star of 1054: seen by day, then gone, then a cloud that grows', async ({ sky, page }) => {
  await sky.open();
  await sky.load('guest-star-of-1054');
  await sky.settle();
  await sky.slide('day', 2);
  await expect(page.locator('#ctl-look')).toContainText('in sight all day long');
  await expect(sky.label('Moon')).toBeVisible();
  await sky.slide('day', 653);
  await expect(page.locator('#ctl-look')).toContainText('Gone from sight');
  await page.getByRole('button', { name: 'The cloud it left' }).click();
  await sky.frames(3);
  await sky.settle();
  await sky.slide('year', 1100);
  const young = await sky.litShare();
  await sky.slide('year', 2026);
  await expect(page.locator('#ctl-wide')).toContainText('10 light-years');
  expect(await sky.litShare()).toBeGreaterThan(young * 3);
});

test('all of time in one year: the Sun in September, the dinosaurs’ end on 30 December', async ({ sky, page }) => {
  await sky.open();
  await sky.load('all-of-time-in-a-year');
  await sky.settle();
  await sky.slide('at', 0.7);
  await expect(page.locator('#ctl-last')).toContainText('The Sun and Earth: 2 September');
  await expect(sky.label('^Sep$')).toBeVisible();
  await page.getByRole('button', { name: 'December', exact: true }).click();
  await sky.slide('at', 0.95);
  await expect(page.locator('#ctl-last')).toContainText('The dinosaurs die: 30 December');
});
