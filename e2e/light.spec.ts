import { expect, Sky, test } from './helpers';

test('planet pictures are fetched only once they are in sight, and only once each', async ({ sky, page }) => {
  const got: string[] = [];
  page.on('request', (r) => { const m = /textures\/(.+)$/.exec(r.url()); if (m) got.push(m[1]!); });
  await sky.open();
  await sky.settle();
  await sky.frames(5);
  await sky.settle();
  expect(got).toEqual(['2k_sun.jpg']);
  await sky.load('saturns-rings');
  await sky.frames(3);
  await sky.settle();
  expect(got).toContain('2k_saturn.jpg');
  expect(got).toContain('2k_saturn_ring_alpha.png');
  expect(got).not.toContain('2k_mars.jpg');
  await sky.load('sizes');
  await sky.frames(3);
  await sky.settle();
  await sky.load('mercurys-backwards-sun');
  await sky.frames(3);
  await sky.settle();
  expect(got).toContain('2k_mercury.jpg');
  expect(new Set(got).size).toBe(got.length);
});

test('a picture that never comes leaves a plain ball, not a black one', async ({ page }) => {
  let asked = 0;
  await page.route('**/textures/2k_mars.jpg', (r) => { asked++; return r.abort(); });
  const sky = new Sky(page); // not the usual one, which fails on the browser's own note about the lost picture
  await sky.open();
  // Straight from the Sun's side, near enough to fill much of the view.
  await page.evaluate(() => {
    const { engine, app } = window.__somnium, [x, , z] = engine.positionOf({ kind: 'body', id: 'mars' });
    app.options({ enlarge: 1 });
    engine.go({ mode: 'orbit', target: { kind: 'body', id: 'mars' }, yaw: Math.atan2(z, -x), pitch: 0, dist: 0.00008, fov: 50 }, { instant: true });
  });
  await sky.frames(4);
  await sky.settle();
  await sky.frames(2);
  expect(asked).toBe(1);
  // The middle of the ball, clear of the glow of its air round the edge.
  const box = (await page.locator('.label:not([hidden])', { hasText: /^Mars$/ }).boundingBox())!;
  const png = (await page.screenshot({ clip: { x: box.x + box.width / 2 - 5, y: box.y - 150, width: 10, height: 10 } })).toString('base64');
  const [r, g, b] = await page.evaluate(async (b64) => {
    const c = document.createElement('canvas').getContext('2d')!;
    c.drawImage(await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob()), 0, 0);
    return [...c.getImageData(5, 5, 1, 1).data];
  }, png);
  expect(r).toBeGreaterThan(150);
  expect(r).toBeGreaterThan(g! + 40);
  expect(g).toBeGreaterThan(b!);
});
