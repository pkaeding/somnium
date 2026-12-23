import { expect, test } from './helpers';

test('Your birthday sky: a date gives its Moon, planets and star, and the link says what it carries', async ({ sky, page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await sky.open();
  await sky.load('birthday');
  await expect(sky.read('week')).toContainText('9,131 days ago');
  const pick = async (v: string) => { await page.locator('#ctl-day').fill(v); await sky.frames(3); };
  await pick('2020-12-10');
  await expect(sky.read('week')).toContainText('Thursday');
  await expect(sky.read('up')).toContainText('Mars, Jupiter and Saturn');
  await expect(sky.read('star')).toContainText('light-years away');
  await sky.settle();
  await expect(sky.label('Jupiter')).toBeVisible();
  await page.locator('#share').click();
  await expect(page.locator('#toast')).toContainText('contains the date');
  // Out of range: said plainly, and nothing changes.
  await pick('1850-01-01');
  await expect(page.locator('#toast')).toContainText('Choose a day from');
  await expect(sky.read('week')).toContainText('Thursday');
  await pick('1984-05-05');
  await page.locator('#views button[data-view=star]').click();
  await sky.settle();
  await expect(page.locator('.label:not([hidden])', { hasText: 'as old as you' })).toBeVisible();
  // Nothing about it is stored, and the address does not carry it.
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, location.hash])).toEqual([0, 0, '#scene=birthday']);
});
