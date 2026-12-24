import { expect, test } from './helpers';

test('cosmic web: even matter gathers into threads and leaves gaps', async ({ sky, page }) => {
  await sky.open();
  await sky.load('the-cosmic-web');
  await sky.settle();
  const empty = async () => Number((await page.locator('#ctl-empty').innerText()).match(/(\d+)%/)![1]);
  await sky.slide('s', 0);
  await expect.poll(empty).toBe(0);
  await sky.slide('s', 40);
  await expect.poll(empty).toBeGreaterThan(25);
  await expect(sky.label('A crowd of galaxies')).toBeVisible();
  await page.getByRole('button', { name: 'A thin slice' }).click();
  await sky.frames(3);
  await sky.settle();
  await expect(sky.label('A void')).toBeVisible();
  expect(await sky.litShare()).toBeGreaterThan(0.005);
});

test('shape of space: bending it changes the triangle and the beams', async ({ sky, page }) => {
  await sky.open();
  await sky.load('what-shape-is-space');
  await sky.settle();
  await expect(page.locator('#ctl-sum')).toContainText('180°');
  await sky.slide('k', 0.9);
  await expect(page.locator('#ctl-sum')).toContainText('25');
  await sky.slide('k', -0.9);
  await expect(page.locator('#ctl-sum')).toContainText('13');
  await expect(page.locator('#ctl-gap')).toContainText('Spread');
  await page.getByRole('button', { name: 'Two beams of light' }).click();
  await sky.frames(3);
  await sky.settle();
  await sky.slide('k', 0.9);
  await expect(page.locator('#ctl-gap')).toContainText('cross');
});
