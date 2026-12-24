import { expect, test } from './helpers';

test('on a phone held sideways, the title makes way for a picture with a graph', async ({ sky, page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await sky.open();
  const right = async (s: string) => { const b = (await page.locator(s).boundingBox())!; return b.x + b.width; };
  await sky.load('jupiters-storms');
  await expect(page.locator('#menu h1')).toBeInViewport();
  const plain = await right('#menu');
  await sky.load('why-venus-is-so-hot', 'blanket');
  // The picture sits half way to the card. The menu must stop well short of it.
  const middle = (await page.locator('#card').boundingBox())!.x / 2;
  expect(await right('#menu')).toBeLessThan(middle - 80);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.locator('#menu-toggle').click();
  await expect(page.locator('#questions')).toBeVisible();
  await page.locator('#menu-toggle').click();
  await sky.load('jupiters-storms');
  expect(await right('#menu')).toBeCloseTo(plain, 0);
});
