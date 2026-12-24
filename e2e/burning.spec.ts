import { expect, test } from './helpers';

test('Why the Sun shines: coal is too little, and helium comes in three joins', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-the-sun-shines');
  await expect(sky.read('last')).toContainText('billion years');
  await page.locator('#ctl-fuel').selectOption('coal');
  await expect(sky.read('last')).toContainText('5,000 years');
  expect(await sky.litShare()).toBeGreaterThan(0.01);
  await sky.load('why-the-sun-shines', 'chain');
  await sky.slide('k', 0.9);
  await expect(sky.label('Heavy hydrogen').first()).toBeVisible();
  await sky.slide('k', 2.9);
  await expect(sky.label('Helium')).toBeVisible();
  await expect(sky.read('lost')).toContainText('0.7% less');
});
