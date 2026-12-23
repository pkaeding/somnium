import { expect, test } from './helpers';

test('Living on Mars: a blue evening, a moon that rises in the west, and fewer birthdays', async ({ sky }) => {
  await sky.open();
  await sky.load('mars-life');
  await expect(sky.read('sky')).toContainText('blue');
  await sky.slide('hour', 5.5);
  await expect(sky.read('warm')).toContainText('−70 °C');
  await sky.load('mars-life', 'moons');
  await expect(sky.read('phobos')).toContainText('west, climbing');
  await expect(sky.label('Phobos')).toBeVisible();
  await sky.load('mars-life', 'year');
  await sky.slide('sol', 420);
  await expect(sky.read('season')).toContainText('Autumn in the north, spring in the south. Dust storms');
  await sky.slide('age', 47);
  await expect(sky.read('mars-age')).toContainText('25.0');
});
