import { expect, test } from './helpers';

test('Chicxulub: the strike, the dark, and the crater over your city', async ({ sky, page }) => {
  await sky.open();
  await sky.load('chicxulub', 'world');
  await sky.slide('step', 0.02);
  await expect(sky.read('stage')).toContainText('crosses the air');
  await expect(sky.label('Chicxulub')).toBeVisible();
  const before = await sky.litShare();
  await sky.slide('step', 0.72);
  await expect(sky.read('stage')).toContainText('hide the Sun');
  expect(await sky.litShare()).toBeGreaterThan(0.02);
  await expect(sky.read('cold')).toContainText('colder');
  await sky.slide('step', 1);
  await expect(sky.read('stage')).toContainText('sky clears');
  expect(before).toBeGreaterThan(0.05);
  await sky.load('chicxulub', 'here');
  await expect(sky.label('Madrid')).toBeVisible();
  await page.locator('#timebar select').selectOption({ label: 'Sydney' });
  await sky.settle();
  await expect(sky.label('Sydney')).toBeVisible();
});

test('Ice ages: ice at the peak, none extra now, and the graphs', async ({ sky, page }) => {
  await sky.open();
  await sky.load('ice-ages', 'america');
  await expect(sky.read('ice')).toHaveText('98%');
  await expect(sky.label('Laurentide ice sheet')).toBeVisible();
  await sky.slide('ka', 0);
  await expect(sky.read('ice')).toHaveText('0%');
  await expect(sky.label('Laurentide ice sheet')).toHaveCount(0);
  await sky.load('ice-ages', 'record');
  await expect(page.locator('#chart')).toBeVisible();
  await page.selectOption('#ctl-span', 'long');
  await expect(page.locator('#chart')).toBeVisible();
});

test('Younger Dryas: the record, and each cause argued both ways', async ({ sky, page }) => {
  await sky.open();
  await sky.load('younger-dryas');
  await expect(page.locator('#chart')).toBeVisible();
  await expect(sky.read('when')).toContainText('Younger Dryas');
  await page.selectOption('#ctl-cause', 'impact');
  await expect(sky.read('no')).toContainText('No crater');
  await expect(sky.read('standing')).toContainText('Rejected by most');
  await sky.load('younger-dryas', 'map');
  await page.selectOption('#ctl-cause', 'volcano');
  await expect(sky.label('Laacher See')).toBeVisible();
  await expect(page.locator('#chart')).toBeHidden();
});

test('Earth’s past is put away when another scene opens', async ({ sky, page }) => {
  await sky.open();
  await sky.load('ice-ages');
  await sky.load('solar-system');
  expect(await page.evaluate(() => window.__somnium.engine.oldEarth.object.visible)).toBe(false);
  await expect(page.locator('#questions h2')).toHaveText(['More to explore', 'Space and life on Earth']);
});
