import { expect, test } from './helpers';

test('Starlight: choosing stars and elements, and sliding toward red', async ({ sky, page }) => {
  await sky.open();
  await sky.load('starlight');
  const strip = page.locator('#spectrum canvas');
  const picture = () => strip.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  await expect(page.locator('#spectrum-title')).toContainText('Sunlight');
  await expect(sky.read('shift')).toContainText('At 656');
  const sun = await picture();
  await page.selectOption('#ctl-star', 'Vega');
  await expect(page.locator('#spectrum-title')).toContainText('Vega');
  const vega = await picture();
  expect(vega).not.toBe(sun);
  await page.selectOption('#ctl-element', 'helium');
  await expect(sky.read('note')).toContainText('1868');
  await sky.slide('speed', 10);
  await expect(sky.read('shift')).toContainText('too red to see');
  expect(await picture()).not.toBe(vega);
});

test('Starlight: the row of ten fits, and leaves with the scene', async ({ sky, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sky.open();
  await sky.load('starlight', 'row');
  const strip = (await page.locator('#spectrum').boundingBox())!;
  const card = (await page.locator('#card').boundingBox())!;
  expect(strip.y).toBeGreaterThan(50);
  expect(strip.y + strip.height).toBeLessThanOrEqual(card.y);
  expect(strip.x + strip.width).toBeLessThanOrEqual(390);
  await sky.load('night-sky');
  await expect(page.locator('#spectrum')).toBeHidden();
});
