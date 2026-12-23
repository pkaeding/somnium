import { expect, test } from './helpers';

test('Why worlds are round: grow one, look at real ones, spin one until it flies apart', async ({ sky, page }) => {
  await sky.open();
  await sky.load('round-worlds');
  await expect(sky.read('shape')).toContainText('Lumpy');
  await sky.slide('size', 3);
  await expect(sky.read('shape')).toContainText('Round');
  await expect(sky.label('1,000 km')).toBeVisible();
  await sky.load('round-worlds', 'real');
  for (const [w, text] of [['vesta', 'south end'], ['moon', 'few parts in a thousand']] as const) {
    await page.locator('#ctl-world').selectOption(w);
    await expect(sky.read('about')).toContainText(text);
  }
  await sky.load('round-worlds', 'spin');
  await expect(sky.read('squash')).toContainText('1 part in 230');
  await sky.slide('day', 0.29);
  await expect(sky.read('squash')).toContainText('Too fast');
});
