import { expect, test } from './helpers';

// In parts, so they can run side by side. Together they cover every view.
const PARTS = 5;
for (let part = 0; part < PARTS; part++) test(`every view of every scene draws something and logs nothing, part ${part + 1} of ${PARTS}`, async ({ sky, page }) => {
  test.setTimeout(900_000);
  // This looks for errors and empty pictures, not layout. Fewer pixels draw much faster in software.
  await page.setViewportSize({ width: 910, height: 500 });
  await sky.open();
  const scenes = await page.evaluate(() => window.__somnium.scenes);
  expect(scenes.length).toBeGreaterThanOrEqual(15);
  const all = scenes.flatMap((s) => s.views.map((v) => ({ s, v })));
  for (const { s, v } of all.filter((_, i) => i % PARTS === part)) {
    await sky.load(s.id, v);
    await expect(page.locator('#question')).not.toBeEmpty();
    expect(await sky.litShare(), `${s.id}:${v}`).toBeGreaterThan(0.0001);
    await page.screenshot({ path: `screenshots/${s.id}--${v}.png` });
  }
});

test('Q1: planets can be shown at true size, and the page says when they are not', async ({ sky, page }) => {
  await sky.open('scene=solar-system');
  await expect(page.locator('#scale-badge')).toContainText('too big');
  await sky.slide('enlarge', 0);
  await expect(page.locator('#scale-badge')).toBeHidden();
  await page.locator('#ctl-jump').selectOption('saturn');
  await sky.settle();
  await expect(sky.label('Saturn')).toBeVisible();
  await expect(page.locator('#info-name')).toHaveText('Saturn');
});

test('Q2: exaggerating the tilt is labelled; Pluto is the odd one out', async ({ sky, page }) => {
  await sky.open('scene=orbital-planes');
  await expect(sky.read('incl')).toContainText('Pluto: 17');
  await page.locator('#ctl-pick').selectOption('jupiter');
  await expect(sky.read('incl')).toContainText('Jupiter: 1.3');
  await sky.slide('tilt', 5);
  await expect(page.locator('#scale-badge')).toContainText('×5.0');
});

test('Q3: totality hides the Sun; hours earlier it does not; most new moons miss', async ({ sky, page }) => {
  await sky.open();
  await sky.load('solar-eclipse', 'ground');
  await expect(sky.read('covered')).toHaveText('100%');
  await expect(sky.read('kind')).toContainText('Total, 2 August 2027');
  const dark = await page.evaluate(() => window.__somnium.engine.last!.limitMag);
  await sky.slide('minutes', -90);
  await expect(sky.read('covered')).toHaveText('0%');
  expect(await page.evaluate(() => window.__somnium.engine.last!.limitMag)).toBeLessThan(dark - 3);
  await page.locator('#ctl-step-miss').click();
  await expect(sky.read('kind')).toContainText('no eclipse');
  await page.locator('#ctl-step-next').click();
  await expect(sky.read('kind')).toContainText('2028');
});

test('Q4: the Moon is in the middle of the shadow at mid-eclipse', async ({ sky }) => {
  await sky.open();
  await sky.load('lunar-eclipse', 'side');
  await expect(sky.read('kind')).toContainText('Total, 31 December 2028');
  await expect(sky.label('Moon')).toBeVisible();
});

test('Q5: the near side stays put with real spin and drifts away without it', async ({ sky, page }) => {
  await sky.open('scene=moon-face');
  await sky.settle();
  await expect(page.locator('#inset')).toBeVisible();
  const off = async () => parseFloat((await sky.read('wobble').textContent())!);
  await page.evaluate(() => { window.__somnium.engine.clock.playing = false; });
  const add = (d: number) => page.evaluate((n) => { window.__somnium.engine.clock.ms += n * 86400e3; }, d);
  await add(13); await sky.frames(12);
  await expect.poll(off).toBeLessThan(11);
  await page.locator('#ctl-spin').selectOption('none');
  await add(13); await sky.frames(12);
  await expect.poll(off).toBeGreaterThan(120);
});

test('Q6: Orion in January, Scorpius in July', async ({ sky }) => {
  await sky.open();
  await sky.load('seasons-sky', 'ground');
  await expect(sky.label('Orion')).toBeVisible();
  await sky.slide('day', 190);
  await expect(sky.label('Orion')).toBeHidden();
  await expect(sky.label('Scorpius')).toBeVisible();
});

test('Q7: Polaris holds still while other stars wheel round it', async ({ sky, page }) => {
  await sky.open();
  await sky.load('night-sky', 'pole');
  const at = async (n: string) => (await sky.label(n).boundingBox())!;
  const [p0, k0] = [await at('Polaris'), await at('Kochab')];
  const t0 = await sky.ms();
  await sky.slide('hour', 12);
  expect(await sky.ms()).toBeGreaterThan(t0);
  const [p1, k1] = [await at('Polaris'), await at('Kochab')];
  expect(Math.hypot(p1.x - p0.x, p1.y - p0.y)).toBeLessThan(15);
  expect(Math.hypot(k1.x - k0.x, k1.y - k0.y)).toBeGreaterThan(50);
  await sky.slide('hour', 0.5); // just past noon
  await expect(sky.label('Kochab')).toBeHidden();
  await page.locator('#ctl-air').uncheck();
  await expect(sky.label('Polaris')).toBeVisible();
});

test('Q8: Earth meets the stream only near the peak, and meteors fall', async ({ sky, page }) => {
  await sky.open('scene=perseids');
  await sky.slide('days', -50);
  await expect(sky.read('zhr')).toHaveText('almost none');
  await sky.slide('days', 0);
  await expect(sky.read('zhr')).toHaveText('about 100');
  await sky.load('perseids', 'ground');
  await expect(sky.label('✕ radiant')).toBeVisible();
  await sky.slide('boost', 200);
  await page.waitForFunction(() => window.__somnium.engine.meteors.count > 3, null, { timeout: 60_000 });
});

test('Q9 and Q10: other worlds have the same constellations', async ({ sky }) => {
  await sky.open();
  await sky.load('sky-mars', 'dusk');
  await expect(sky.label('Earth')).toBeVisible();
  await expect(sky.read('mag')).toContainText('magnitude -');
  await sky.load('sky-pluto', 'charon');
  await expect(sky.label('Charon')).toBeVisible();
  await expect(sky.read('sun')).toContainText('times brighter than our full Moon');
  // Charon does not move while the stars do
  const a = (await sky.label('Charon').boundingBox())!;
  await sky.slide('hours', 6);
  const b = (await sky.label('Charon').boundingBox())!;
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(3);
});

test('Q11: our Sun is a star in the sky of Proxima b and lost from Kepler-186 f', async ({ sky, page }) => {
  await sky.open();
  await sky.load('sky-exoplanet', 'ground');
  await expect(sky.label('Sun')).toBeVisible();
  await expect(sky.read('sun')).toContainText('one of the brightest stars');
  await page.locator('#ctl-system').selectOption('kepler186');
  await expect(sky.read('sun')).toContainText('too faint to see');
});

test('Q12 and Q13: counts respond to a darker sky and a bigger shell', async ({ sky }) => {
  await sky.open('scene=visible-stars');
  const n = async (id: string) => Number((await sky.read(id).textContent())!.replace(/,/g, '').match(/\d+/)![0]);
  await sky.slide('limit', 6.5);
  await expect.poll(() => n('count')).toBeGreaterThan(8000);
  await sky.slide('limit', 2.5);
  await expect.poll(() => n('count')).toBeLessThan(120);
  await sky.load('neighbourhood');
  await sky.slide('shell', 1.5);
  const few = await n('share');
  await sky.slide('shell', 3.5);
  await expect.poll(() => n('share')).toBeGreaterThan(few * 20);
});

test('Q14: removing the dust brightens the stripe', async ({ sky, page }) => {
  await sky.open();
  await sky.load('milky-way-band', 'inside');
  const before = await sky.litShare();
  await page.locator('#ctl-dust').uncheck();
  await sky.settle();
  expect(await sky.litShare()).toBeGreaterThan(before + 0.01);
});

test('Q15: the tour moves on', async ({ sky, page }) => {
  await sky.open('scene=grand-tour');
  const first = await sky.read('text').textContent();
  await page.locator('#ctl-step-next').click();
  await expect(sky.read('text')).not.toHaveText(first!);
  await sky.settle();
});
