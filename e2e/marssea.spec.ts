import { expect, test } from './helpers';

test('lost seas of Mars: fill the lowlands, freeze them, and let them dry out', async ({ sky, page }) => {
  await sky.open();
  await sky.load('mars-seas');
  await sky.settle();
  await expect(page.locator('#ctl-spread')).toContainText(/1[23]0 metres/);
  await expect(sky.label('Northern plains')).toBeVisible();
  // The middle of the northern plains: blue under water, red when dry.
  const middle = () => page.evaluate(() => new Promise<number[]>((done) => requestAnimationFrame(() => {
    const c = document.querySelector<HTMLCanvasElement>('#sky')!, k = document.createElement('canvas'); k.width = k.height = 9; const g = k.getContext('2d')!;
    const box = document.querySelector('#labels')!.getBoundingClientRect(), l = [...document.querySelectorAll('#labels *')].find((e) => e.textContent === 'Northern plains')!.getBoundingClientRect();
    const s = c.width / box.width; g.drawImage(c, (l.x + l.width / 2) * s - 20, (l.y + l.height / 2) * s - 20, 40, 40, 0, 0, 9, 9); const d = g.getImageData(0, 0, 9, 9).data, o = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) o[i % 4]! += d[i]! / 81; done(o);
  })));
  const wet = await middle();
  expect(wet[2]!).toBeGreaterThan(wet[0]!);
  await page.locator('#ctl-frozen').check();
  await sky.frames(3);
  const ice = await middle();
  expect(ice[0]!).toBeGreaterThan(wet[0]! * 1.5);
  await page.locator('#ctl-claim').selectOption('now');
  await sky.frames(3);
  const dry = await middle();
  expect(dry[0]!).toBeGreaterThan(dry[2]! * 1.3);
  await expect(page.locator('#ctl-much')).toContainText('Nothing');
});
