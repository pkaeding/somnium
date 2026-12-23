import { expect, test } from './helpers';

test('Oceans under the ice: dive to both sea floors, then fly through the spray', async ({ sky }) => {
  await sky.open();
  await sky.load('ocean-moons');
  await expect(sky.label('Rock')).toBeVisible();
  await sky.slide('depth', 10);
  await expect(sky.read('where')).toContainText('In the ice');
  await sky.slide('depth', 120);
  await expect(sky.read('where')).toContainText('sea floor');
  await expect(sky.read('press')).toContainText('Deeper than our deepest trench');
  await sky.load('ocean-moons', 'enceladus');
  await sky.slide('depth', 68);
  await expect(sky.read('press')).toContainText('Whales');
  await sky.load('ocean-moons', 'plume');
  await sky.slide('secs', 0);
  await expect(sky.read('high')).toContainText('49 km');
  await expect(sky.read('high')).toContainText('In the thick of it');
  await expect(sky.label('Cassini')).toBeVisible();
});
