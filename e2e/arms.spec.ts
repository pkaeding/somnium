import { expect, test } from './helpers';

test('Why galaxies have arms: painted ones wind up, a jam lets stars through', async ({ sky, page }) => {
  await sky.open();
  await sky.load('why-galaxies-have-arms');
  await expect(sky.read('wound')).toContainText('Look like a real spiral', { timeout: 30000 });
  await page.getByRole('button', { name: 'Paint them again' }).click();
  await expect(sky.read('wound')).toContainText('Straight');
  await sky.load('why-galaxies-have-arms', 'wave');
  await expect(sky.label('One star')).toBeVisible();
  await expect(sky.read('star')).toContainText(/arm/);
  await sky.slide('pull', 0);
  await expect(sky.read('star')).toContainText('smooth crowd');
});
