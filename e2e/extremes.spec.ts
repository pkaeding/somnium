import { expect, test } from './helpers';

test('biggest stars: step along the row, from the Earth to one that would swallow Jupiter', async ({ sky, page }) => {
  await sky.open();
  await sky.load('how-big-can-stars-get');
  await sky.settle();
  await expect(sky.label('^The Sun$')).toBeVisible();
  await sky.slide('step', 9);
  await expect(page.locator('#ctl-here')).toContainText('reach past Jupiter');
  await expect(sky.label('^Stephenson 2 DFK 1$')).toBeVisible();
  expect(await sky.litShare()).toBeGreaterThan(0.03);
  await page.getByRole('button', { name: 'Smaller', exact: true }).click();
  await expect(page.locator('#ctl-note')).toContainText('Often called the biggest', { timeout: 15000 });
});

test('strongest magnets: bank cards far off, no chemistry close up, and a quake that lights the sky', async ({ sky, page }) => {
  await sky.open();
  await sky.load('strongest-magnet');
  await sky.settle();
  await expect(page.locator('#ctl-effect')).toContainText('bank card');
  await expect(sky.label('^You$')).toBeVisible();
  await sky.slide('km', 3);
  await expect(page.locator('#ctl-effect')).toContainText('Deadly');
  const calm = await sky.litShare();
  // The flash fades within seconds, so each try sets off a new one.
  await expect(async () => {
    await page.getByRole('button', { name: 'Crack the crust' }).click();
    await sky.frames(2);
    expect(await sky.litShare()).toBeGreaterThan(calm * 1.15);
  }).toPass({ timeout: 30000 });
});

test('brightest explosions: dark, then jets, then a blaze if you stand in the beam', async ({ sky, page }) => {
  await sky.open();
  await sky.load('brightest-explosion');
  await sky.settle();
  await sky.slide('t', 5);
  const before = await sky.litShare();
  await sky.slide('t', 20);
  await expect(page.locator('#ctl-now')).toContainText('you would see no gamma rays');
  expect(await sky.litShare()).toBeGreaterThan(before);
  await sky.slide('wide', 5);
  await expect(page.locator('#ctl-chance')).toContainText('One in about 260');
  await page.getByRole('button', { name: 'Down the beam' }).click();
  await sky.frames(3);
  await sky.settle();
  await sky.slide('t', 14);
  await expect(page.locator('#ctl-now')).toContainText('A blaze of gamma rays');
  expect(await sky.litShare()).toBeGreaterThan(before * 2);
});

test('rain from space: a shower falls and muons reach the ground', async ({ sky, page }) => {
  await sky.open();
  await sky.load('rain-from-space');
  await sky.settle();
  await sky.slide('front', 0.1);
  await expect(page.locator('#ctl-down')).toContainText('Still falling');
  const early = await sky.litShare();
  await sky.slide('front', 1);
  await expect(page.locator('#ctl-down')).toContainText(/\d+ muons/);
  expect(await sky.litShare()).toBeGreaterThan(early);
});
