import { readFileSync } from 'node:fs';
import { expect, test } from './helpers';

test('Sundial: hours behind the clock in Madrid, a figure of eight, and a pattern to save', async ({ sky, page }) => {
  await sky.open();
  await sky.load('sundial');
  await expect(sky.read('reads')).toContainText('2 h 21 min behind');
  await expect(sky.label('15')).toBeVisible();
  await sky.slide('clock', 2);
  await expect(sky.read('reads')).toContainText('The Sun is down');
  await page.locator('#place').selectOption({ label: 'Tokyo' });
  await expect(sky.read('summer')).toContainText('never change');
  await sky.load('sundial', 'why');
  await sky.slide('day', 306);
  await expect(sky.read('sun')).toContainText('16 minutes fast');
  await expect(sky.label('3 November')).toBeVisible();
  await page.locator('#place').selectOption({ label: 'Sydney' });
  await sky.load('sundial', 'make');
  await expect(page.locator('#chart-title')).toHaveText('A paper sundial for Sydney');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save it to print' }).click()]);
  expect(file.suggestedFilename()).toBe('sundial-sydney.svg');
  expect(readFileSync(await file.path(), 'utf8')).toContain('true south');
  await page.locator('#place').selectOption({ label: 'Nairobi' });
  await expect(sky.read('how')).toContainText('will not work');
  await expect(page.locator('#chart')).toBeHidden();
});
