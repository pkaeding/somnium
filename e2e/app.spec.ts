import { expect, test } from './helpers';

test('deep links, the question list and Next all load scenes', async ({ sky, page }) => {
  await sky.open('scene=sky-mars');
  await expect(page.locator('#question')).toContainText('Mars');
  await page.locator('#next').click();
  await expect(page.locator('#question')).toContainText('Pluto');
  expect(page.url()).toContain('scene=sky-pluto');
  await page.locator('#questions button', { hasText: 'Lunar eclipse' }).click();
  await expect(page.locator('#question')).toContainText('lunar eclipse');
});

test('an unknown scene falls back to the first', async ({ sky, page }) => {
  await sky.open('scene=nonsense');
  await expect(page.locator('#question')).toContainText('solar system');
});

test('one continuous flight from the ground to outside the galaxy', async ({ sky, page }) => {
  await sky.open();
  await sky.load('milky-way-band', 'ground');
  await page.locator('#views button', { hasText: 'Leave the disc' }).click();
  const seen: number[] = [];
  await expect.poll(async () => {
    const s = await page.evaluate(() => ({ d: window.__cosmos.engine.last!.sunDist, go: window.__cosmos.engine.travelling }));
    seen.push(s.d);
    return s.go;
  }, { timeout: 90_000, intervals: [150] }).toBe(false);
  // Passed through interplanetary and interstellar space on the way
  expect(seen.some((d) => d > 5 && d < 1e6)).toBe(true);
  expect(seen.at(-1)!).toBeGreaterThan(4e9);
});

test('dragging looks around, scrolling zooms, and neither goes through a planet', async ({ sky, page }) => {
  await sky.open();
  await sky.load('solar-system', 'inner');
  const view = () => page.evaluate(() => window.__cosmos.engine.view as { yaw: number; dist: number });
  const a = await view();
  await page.mouse.move(560, 300);
  await page.mouse.down();
  await page.mouse.move(660, 330, { steps: 4 });
  await page.mouse.up();
  expect((await view()).yaw).not.toBeCloseTo(a.yaw, 2);
  for (let i = 0; i < 60; i++) await page.mouse.wheel(0, -400);
  await sky.frames(2);
  const min = await page.evaluate(() => { const e = window.__cosmos.engine; return e.view.mode === 'orbit' ? e.minDistance(e.view.target) : 0; });
  expect((await view()).dist).toBeGreaterThanOrEqual(min);
  expect((await view()).dist).toBeLessThan(min * 1.2);
  for (let i = 0; i < 80; i++) await page.mouse.wheel(0, 400);
  await sky.frames(2);
  expect((await view()).dist).toBeGreaterThan(1e9);
});

test('clicking a planet label goes there and says what it is', async ({ sky, page }) => {
  await sky.open();
  await sky.load('solar-system', 'inner');
  await sky.label('Venus').click();
  await expect(page.locator('#info-name')).toHaveText('Venus');
  await expect(page.locator('#info-dist')).toContainText('from Earth');
});

test('time controls', async ({ sky, page }) => {
  await sky.open();
  await sky.load('solar-system');
  await page.locator('#play').click();
  const t = await sky.ms();
  await sky.frames(5);
  expect(await sky.ms()).toBeGreaterThan(t);
  await page.locator('#play').click();
  await page.locator('#date').fill('1969-07-20T20:17');
  await page.locator('#date').blur();
  expect(await sky.ms()).toBe(Date.UTC(1969, 6, 20, 20, 17));
});

test('moving to Sydney turns the sky over', async ({ sky, page }) => {
  await sky.open();
  await sky.load('night-sky', 'pole');
  await expect(sky.label('Polaris')).toBeVisible();
  await page.locator('#place').selectOption({ label: 'Sydney' });
  await sky.settle();
  await expect(sky.label('Polaris')).toBeHidden();
  await expect(sky.label('S')).toBeVisible();
});

test('declining to share a location keeps the city and explains', async ({ sky, page }) => {
  await sky.open();
  await page.locator('#place').selectOption('me');
  await expect(page.locator('#toast')).toBeVisible();
  await expect(page.locator('#place')).toHaveValue('0');
  expect(page.url()).not.toMatch(/lat|lon/);
});

test('makes no requests to other sites', async ({ sky, page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost') && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
  await sky.open();
  await sky.settle();
  expect(outside).toEqual([]);
});

test('fits a phone', async ({ sky, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sky.open('scene=moon-face');
  await sky.settle();
  const wide = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.panel')].filter((p) => p.offsetParent && p.getBoundingClientRect().right > innerWidth + 1).map((p) => p.id));
  expect(wide).toEqual([]);
  await page.screenshot({ path: 'screenshots/phone.png' });
  await page.locator('#menu-toggle').click();
  await expect(page.locator('#questions')).toBeVisible();
});
