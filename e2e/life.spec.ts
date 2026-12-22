import { expect, test } from './helpers';

test('Life of a star: the Sun swallows Earth’s orbit, then ends as a white dwarf beside Earth', async ({ sky, page }) => {
  await sky.open();
  await sky.load('life');
  await expect(sky.read('size')).toHaveText('As wide as the Sun');
  await expect(sky.label('The Sun today')).toBeVisible();
  await sky.load('life', 'planets');
  await expect(sky.label('Earth')).toBeVisible();
  let inside = 0;
  for (let p = 0.58; p < 0.72; p += 0.004) {
    await sky.slide('life', p);
    await page.waitForTimeout(60);
    if ((await sky.read('earth').textContent()) === 'Inside the star') inside++;
  }
  expect(inside).toBeGreaterThan(0);
  await sky.load('life');
  await sky.slide('life', 0.99);
  await expect(sky.label('White dwarf')).toBeVisible();
  await expect(sky.label('Earth')).toBeVisible();
  await expect(sky.read('size')).toContainText('times as wide as Earth');
});

test('Life of a star: heavy stars end differently, and die first', async ({ sky, page }) => {
  await sky.open();
  await sky.load('life');
  await page.selectOption('#ctl-mass', '15');
  await sky.slide('life', 0.75);
  await expect(sky.label('Supernova')).toBeVisible();
  await sky.slide('life', 1);
  await expect(sky.read('size')).toHaveText('24 km wide');
  await page.selectOption('#ctl-mass', '40');
  await sky.slide('life', 1);
  await expect(sky.label('Black hole')).toBeVisible();
  await sky.slide('clock', 7);
  await expect(page.locator('#scale-badge')).toContainText('Sizes evened out');
  await expect(sky.read('five')).toContainText('15 Suns: burning hydrogen. 40 Suns: black hole');
  // The camera flies to the row first, which takes longer on a busy machine.
  await sky.settle();
  await expect(sky.label('40 Suns')).toBeVisible();
  await page.locator('#ctl-play').click();
  await expect(sky.read('five')).toBeVisible();
  await sky.load('solar-system');
  await expect(sky.label('Earth')).toBeVisible();
});
