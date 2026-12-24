import { expect, test, type Sky } from './helpers';

const num = async (sky: Sky, id: string) => parseFloat((await sky.read(id).textContent())!.replace(/^\D*/, ''));

test('the list is in sections, one open at a time, and follows the scene', async ({ sky, page }) => {
  await sky.open();
  const open = page.locator('#questions details[open] h2');
  await expect(open).toHaveText(['The solar system']);
  await page.locator('#questions summary', { hasText: 'Sun, Moon and Earth' }).click();
  await expect(open).toHaveText(['Sun, Moon and Earth']);
  await page.locator('#questions button', { hasText: 'Moon phases' }).click();
  await expect(page.locator('#question')).toHaveText('Why does the Moon change shape?');
  // The list makes room for the inset, and keeps the current entry in sight.
  await sky.settle();
  await sky.frames(8);
  const [menu, inset, entry] = await Promise.all(['#menu', '#inset', '#questions button[aria-current=true]'].map(async (s) => (await page.locator(s).boundingBox())!));
  expect(menu!.y + menu!.height).toBeLessThan(inset!.y);
  expect(entry!.y + entry!.height).toBeLessThanOrEqual(menu!.y + menu!.height + 1);
  // Arriving some other way opens the right section too.
  await sky.load('ripples');
  await expect(open).toHaveText(['Black holes and extremes']);
  await expect(page.locator('#questions button[aria-current=true]')).toBeInViewport();
});

test('Moon phases: the slider runs from new to full, and a half moon is far from the shadow', async ({ sky, page }) => {
  await sky.open();
  await sky.load('moon-phases');
  await expect(sky.label('Full moon')).toBeVisible();
  await sky.slide('age', 0.1);
  await expect(sky.read('phase')).toHaveText('New moon, 0% lit');
  await sky.slide('age', 14.8);
  await expect(sky.read('phase')).toHaveText('Full moon, 100% lit');
  await page.locator('#ctl-jump-first').click();
  await expect(sky.read('phase')).toHaveText('First quarter, 50% lit');
  await expect(sky.read('high')).toHaveText('6 pm');
  await page.locator('#views button', { hasText: 'shadow' }).click();
  await sky.settle();
  await expect(page.locator('#scale-badge')).toBeHidden();
  const [moon, shadow] = [(await sky.label('Moon').boundingBox())!, (await sky.label("Earth's shadow").boundingBox())!];
  expect(Math.hypot(moon.x - shadow.x, moon.y - shadow.y)).toBeGreaterThan(100);
});

test('Seasons: June is long in Madrid and short in Sydney; no tilt means no seasons', async ({ sky, page }) => {
  await sky.open();
  await sky.load('seasons', 'close');
  await page.locator('#ctl-jump-jun').click();
  await expect(sky.read('length')).toHaveText('Madrid: 15 h 04 min');
  await expect(sky.read('noon')).toContainText('73°');
  await page.locator('#place').selectOption({ label: 'Sydney' });
  await expect(sky.read('length')).toContainText('Sydney: 9 h');
  await sky.slide('tilt', 0);
  await expect(page.locator('#ctl-tilt').locator('xpath=../output')).toContainText('not real');
  await expect(sky.read('length')).toContainText('12 h');
  await page.locator('#ctl-jump-dec').click();
  await expect(sky.read('length')).toContainText('12 h');
  await page.locator('#ctl-real-reset').click();
  await expect(sky.read('length')).toContainText('14 h');
});

test('Retrograde: Mars turns back, slides west, and turns forward again', async ({ sky, page }) => {
  await sky.open();
  await sky.load('retrograde');
  await expect(sky.read('dates')).toHaveText('10 Jan and 1 April 2027');
  const x = async (d: number) => { await sky.slide('days', d); return (await sky.label('Mars').boundingBox())!.x; };
  // East is to the left, as it is when you face south.
  const [a, b, c] = [await x(-100), await x(-60), await x(20)];
  expect(b).toBeLessThan(a);
  expect(c).toBeGreaterThan(b);
  await sky.slide('days', 0);
  await expect(sky.read('way')).toContainText('backwards');
  await sky.slide('days', 60);
  await expect(sky.read('way')).toContainText('forwards');
  await page.locator('#ctl-step-next').click();
  await expect(sky.read('dates')).toContainText('2029');
});

test('Pole star: Polaris now, Thuban for the pyramids, Vega later; the clock stays put', async ({ sky, page }) => {
  await sky.open();
  await sky.load('pole-star');
  const t = await sky.ms();
  await expect(sky.read('star')).toContainText('Polaris');
  await sky.slide('year', -2799);
  await expect(sky.read('star')).toContainText('Thuban');
  expect(await num(sky, 'star')).toBeLessThan(0.5);
  await expect(sky.label('pole, 2800 BC')).toBeVisible();
  await page.locator('#ctl-jump-vega').click();
  await expect(sky.read('star')).toContainText('Vega');
  await sky.slide('year', 1);
  await expect(sky.read('star')).toContainText('too far');
  expect(await sky.ms()).toBe(t);
});

test('Star drift: stars, names, figures and centres move together, and zero is today', async ({ sky, page }) => {
  await sky.open();
  await sky.load('star-drift', 'dipper');
  const box = async (n: string) => (await sky.label(n).boundingBox())!;
  const [dubhe, bear] = [await box('Dubhe'), await box('Ursa Major')];
  const uniforms = () => page.evaluate(() => { const e = window.__somnium.engine; return [e.stars, e.constellations].map((l) => l.object.material.uniforms.uYears!.value as number); });
  expect(await uniforms()).toEqual([0, 0]);
  await sky.slide('years', 100000);
  expect(await uniforms()).toEqual([100000, 100000]);
  const later = await box('Dubhe');
  expect(Math.hypot(later.x - dubhe.x, later.y - dubhe.y)).toBeGreaterThan(40);
  expect((await box('Ursa Major')).x).not.toBeCloseTo(bear.x, 0);
  await page.locator('#ctl-now-reset').click();
  await sky.frames(3);
  expect((await box('Dubhe')).x).toBeCloseTo(dubhe.x, 0);
  await sky.load('star-drift', 'orion');
  await expect(sky.label('Orion Nebula')).toBeVisible();
  await sky.slide('years', 50000);
  await expect(sky.label('Orion Nebula')).toBeHidden();
  await page.locator('#ctl-star').selectOption('Betelgeuse');
  await sky.slide('years', -100000);
  expect(await num(sky, 'moved')).toBeLessThan(2);
  await page.locator('#ctl-star').selectOption('Arcturus');
  await expect.poll(() => num(sky, 'moved')).toBeGreaterThan(30);
});

test('Light time: pick a year, get the stars whose light left then', async ({ sky, page }) => {
  await sky.open();
  await sky.load('light-time');
  await sky.slide('ago', Math.log10(25));
  await expect(sky.read('stars')).toContainText('Vega (2001)');
  await sky.settle();
  await expect(sky.label('Vega, 2001')).toBeVisible();
  await sky.load('light-time', 'sphere');
  await page.locator('#ctl-jump-moon').click();
  await expect(sky.read('stars')).toContainText('Zosma');
  expect(await page.evaluate(() => window.__somnium.engine.neighbourhood.shellPc * 3.2616)).toBeCloseTo(57, 0);
});

test('scenes leave nothing behind, whatever order you visit them in', async ({ sky, page }) => {
  await sky.open();
  const state = () => page.evaluate(() => {
    const e = window.__somnium.engine;
    return JSON.stringify({ o: e.options, v: e.view, y: e.catalog.years, l: e.lines.size, s: e.spinOverride.size, h: e.constellations.highlight, i: e.inset, n: e.neighbourhood.visible, sh: e.neighbourhood.shellPc, c: e.shadows.caster, ms: e.clock.ms, r: e.clock.rate });
  });
  const ids = ['moon-phases', 'seasons', 'retrograde', 'pole-star', 'star-drift', 'light-time', 'solar-system', 'night-sky'];
  const fresh: Record<string, string> = {};
  for (const id of ids) { await sky.load(id); fresh[id] = await state(); }
  const mess: [string, string | undefined, () => Promise<void>][] = [
    ['moon-phases', 'shadow', () => sky.slide('age', 20)],
    ['seasons', 'close', () => sky.slide('tilt', 80)],
    ['retrograde', 'space', () => page.locator('#ctl-step-next').click()],
    ['pole-star', 'space', () => sky.slide('year', -5000)],
    ['star-drift', 'orion', async () => { await sky.slide('years', 60000); await page.locator('#ctl-run').check(); await page.locator('#ctl-ghost').uncheck(); }],
    ['light-time', 'sphere', () => sky.slide('ago', 3)],
  ];
  for (const [id, view, act] of mess) {
    await sky.load(id, view);
    await act();
    for (const next of ['solar-system', 'night-sky', id]) {
      await sky.load(next);
      expect(await state(), `${next} after ${id}`).toBe(fresh[next]);
    }
  }
  await sky.load('seasons');
  await expect(page.locator('#ctl-tilt').locator('xpath=../output')).toHaveText('23.4° (real)');
});
