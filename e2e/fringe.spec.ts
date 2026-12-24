import { expect, test } from './helpers';

test('solar system’s edge: from the planets to the Oort cloud', async ({ sky, page }) => {
  await sky.open();
  await sky.load('where-the-solar-system-ends');
  await sky.settle();
  await sky.slide('log', 1.75);
  await expect(page.locator('#ctl-zone')).toContainText('Kuiper belt');
  await expect(sky.label('^Neptune$')).toBeVisible();
  await expect(page.locator('#ctl-trip')).toContainText('Already past it');
  await sky.slide('log', 2.35);
  await expect(sky.label('Voyager 1')).toBeVisible();
  await sky.slide('log', 4.95);
  await expect(page.locator('#ctl-zone')).toContainText('Oort cloud');
  await expect(sky.label('Oort cloud')).toBeVisible();
  expect(await sky.litShare()).toBeGreaterThan(0.005);
});

test('galaxy that eats: a small galaxy is pulled into a long stream', async ({ sky, page }) => {
  await sky.open();
  await sky.load('galaxy-that-eats-galaxies');
  await sky.settle();
  await sky.slide('t', 0);
  await expect(sky.label('The small galaxy')).toBeVisible();
  const held = async () => parseInt(await page.locator('#ctl-left').innerText().then((t) => t.match(/(\d+) in every/)![1]!));
  expect(await held()).toBeGreaterThan(90);
  const whole = await sky.litShare();
  await sky.slide('t', 5);
  expect(await held()).toBeLessThan(25);
  expect(await sky.litShare()).toBeGreaterThan(whole * 1.5);
});
