import { expect, test } from './helpers';

test('Big Moon: the same size all night, and huge behind a distant house', async ({ sky, page }) => {
  await sky.open();
  await sky.load('big-moon');
  await expect(sky.label('a hole-punch hole at arm’s length')).toBeVisible();
  const px = () => page.evaluate(() => window.__somnium.engine.bodies.pxRadius.get('moon')!);
  const width = async () => parseFloat((await sky.read('width').textContent())!.match(/([\d.]+)°/)![1]!);
  const [w, p] = [await width(), await px()];
  await sky.slide('hours', 6);
  expect(Math.abs((await width()) / w - 1)).toBeLessThan(0.025);
  expect(Math.abs((await px()) / p - 1)).toBeLessThan(0.025);
  await expect(sky.read('versus')).toContainText('wider');

  await sky.load('big-moon', 'photo');
  await sky.slide('away', Math.log10(50));
  await sky.settle();
  const near = await px();
  await sky.slide('away', 3);
  expect((await px()) / near).toBeGreaterThan(15);
  await expect(sky.read('covers')).toContainText('times the walker’s height');
  await expect(sky.label('a hole-punch hole at arm’s length')).toBeHidden();
});

test('Big Moon: somewhere else stands in for the pole', async ({ sky, page }) => {
  await sky.open();
  await sky.load('big-moon');
  await page.locator('#place').selectOption({ label: 'North Pole' });
  await expect(page.locator('#toast')).toContainText('Madrid');
  await sky.settle();
  await expect(sky.label('a hole-punch hole at arm’s length')).toBeVisible();
});
