import { expect, test } from './helpers';

test('Saturn’s rings: real ones, a broken moon, and the year they vanish', async ({ sky }) => {
  await sky.open();
  await sky.load('saturns-rings');
  await expect(sky.label('B ring')).toBeVisible();
  expect(await sky.litShare()).toBeGreaterThan(0.05);
  await sky.load('saturns-rings', 'break');
  await expect(sky.read('fate')).toContainText('In pieces', { timeout: 20000 });
  await sky.slide('at', 180000);
  await expect(sky.read('fate')).toContainText('Holds together');
  await sky.load('saturns-rings', 'tilt');
  await sky.slide('year', 2038.8);
  await expect(sky.read('open')).toContainText('edge-on');
});
