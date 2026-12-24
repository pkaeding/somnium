import { expect, test } from './helpers';

test('Why we have leap years: three rules, and six hours short', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-leap-years');
  await sky.slide('years', 400);
  await expect(sky.read('spring')).toContainText('97 days late');
  await page.locator('#ctl-rule').selectOption('gregorian');
  await expect(sky.read('spring')).toContainText('Still in place');
  await expect(sky.label('Spring')).toBeVisible();
  await sky.load('why-leap-years', 'why');
  await expect(sky.read('leap')).toContainText('2100 no');
  await expect(sky.label('New Year 1')).toBeVisible({ timeout: 25000 });
});
