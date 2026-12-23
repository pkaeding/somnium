import { expect, test } from './helpers';

test('deep links, the question list and Next all load scenes', async ({ sky, page }) => {
  await sky.open('scene=sky-mars');
  await expect(page.locator('#question')).toContainText('Mars');
  await page.locator('#next').click();
  await expect(page.locator('#question')).toContainText('Pluto');
  expect(page.url()).toContain('scene=sky-pluto');
  await page.locator('#questions summary', { hasText: 'Sun, Moon and Earth' }).click();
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
    const s = await page.evaluate(() => ({ d: window.__somnium.engine.last!.sunDist, go: window.__somnium.engine.travelling }));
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
  const view = () => page.evaluate(() => window.__somnium.engine.view as { yaw: number; dist: number });
  const a = await view();
  await page.mouse.move(560, 300);
  await page.mouse.down();
  await page.mouse.move(660, 330, { steps: 4 });
  await page.mouse.up();
  expect((await view()).yaw).not.toBeCloseTo(a.yaw, 2);
  // One real event proves the wiring; the rest go in a batch, as each would otherwise wait for a frame.
  const spin = (n: number, dy: number) => page.locator('#sky').evaluate((c, [k, d]) => {
    for (let i = 0; i < k!; i++) c.dispatchEvent(new WheelEvent('wheel', { deltaY: d, cancelable: true }));
  }, [n, dy]);
  const before = (await view()).dist;
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => (await view()).dist).toBeLessThan(before);
  await spin(60, -400);
  await sky.frames(2);
  const min = await page.evaluate(() => { const e = window.__somnium.engine; return e.view.mode === 'orbit' ? e.minDistance(e.view.target) : 0; });
  expect((await view()).dist).toBeGreaterThanOrEqual(min);
  expect((await view()).dist).toBeLessThan(min * 1.2);
  await spin(80, 400);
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

test('search flies to a star, a planet from the ground, and a constellation', async ({ sky, page }) => {
  await sky.open();
  await sky.load('night-sky', 'pole');
  await page.locator('#search').fill('satur');
  await expect(page.locator('#hits li').first()).toContainText('Saturn');
  await page.locator('#search').press('Enter');
  await sky.settle();
  await expect(sky.label('Saturn')).toBeVisible();
  await page.locator('#search').fill('orion');
  await page.locator('#hits li').first().click();
  await sky.settle();
  await expect(sky.label('Orion')).toBeVisible();
  await expect(page.locator('#toast')).toContainText('January');
  await page.locator('#search').fill('ring neb');
  await page.locator('#search').press('Enter');
  await expect(page.locator('#info-name')).toHaveText('Ring Nebula');
  await page.locator('#search').fill('qqqq');
  await expect(page.locator('#hits')).toContainText('Nothing by that name');
});

test('a copied link brings back the same view', async ({ sky, page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await sky.open();
  await sky.load('solar-system', 'inner');
  await page.evaluate(() => { const v = window.__somnium.engine.view; if (v.mode === 'orbit') { v.yaw = 1.234; v.dist = 2.5; } });
  await page.locator('#share').click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto('about:blank');
  await page.goto(url);
  await page.waitForFunction(() => !!window.__somnium);
  const v = await page.evaluate(() => window.__somnium.engine.view as { yaw: number; dist: number });
  expect(v.yaw).toBeCloseTo(1.234, 4);
  expect(v.dist).toBeCloseTo(2.5, 4);
});

test('nothing in the sky shows through a planet', async ({ sky, page }) => {
  await sky.open('', true);
  await sky.load('solar-system', 'inner');
  await page.evaluate(() => { window.__somnium.app.options({ enlarge: 1 }); window.__somnium.app.visit({ kind: 'body', id: 'jupiter' }); });
  await sky.settle();
  const at = await page.evaluate(() => { const e = window.__somnium.engine, f = e.last!, j = f.pos.get('jupiter')!; return e.project([j[0] - f.eye[0], j[1] - f.eye[1], j[2] - f.eye[2]])!; });
  const face = async (sky_: boolean) => {
    await page.evaluate((on) => window.__somnium.app.options({ stars: on, constellations: on, limitMag: on ? 11 : 6.5 }), sky_);
    await sky.frames(3);
    return page.screenshot({ clip: { x: at.x - 90, y: at.y - 90, width: 180, height: 180 }, style: '#labels { visibility: hidden }' });
  };
  expect((await face(true)).equals(await face(false))).toBe(true);
});

test('panels stay clear of each other at every desktop width', async ({ sky, page }) => {
  await sky.open();
  for (const width of [910, 1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 700 });
    await sky.frames(2);
    const [menu, bar, card] = await Promise.all(['#menu', '#timebar', '#card'].map(async (q) => (await page.locator(q).boundingBox())!));
    expect(menu!.x + menu!.width, `menu at ${width}`).toBeLessThanOrEqual(bar!.x);
    expect(bar!.x + bar!.width, `bar at ${width}`).toBeLessThanOrEqual(width);
    expect(card!.y + card!.height, `card at ${width}`).toBeLessThanOrEqual(bar!.y);
  }
});

test('the page carries its name, in the tab and above the questions', async ({ sky, page }) => {
  await sky.open();
  await expect(page).toHaveTitle('Somnium: a dream of the night sky');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Somnium\s*a dream of the night sky$/);
});

test('a control answers at once, without waiting for a frame to be drawn', async ({ sky, page }) => {
  await sky.open();
  await sky.load('light-time', 'sphere');
  const [before, after] = await page.evaluate(() => {
    const text = () => document.querySelector('#ctl-stars')!.textContent;
    const was = text();
    document.querySelector<HTMLElement>('#ctl-jump-moon')!.click();
    return [was, text()];
  });
  expect(before).toContain('Porrima');
  expect(after).toContain('Zosma');
});
