import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, test } from './helpers';

const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
/** Problems found by the axe checker, against the WCAG 2.2 AA rules. */
async function faults(page: Page): Promise<string[]> {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const { axe } = window as unknown as { axe: { run(o: unknown): Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }> } };
    const r = await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(' ')).join(', ')}`);
  });
}

test('accessibility checker: every kind of panel, on a big screen and a phone', async ({ sky, page }) => {
  await sky.open();
  for (const [id, view] of [['solar-system'], ['moon-phases'], ['ripples'], ['birthday'], ['oldest-light', 'grow'], ['hidden-worlds'], ['telescope']] as const) {
    await sky.load(id, view);
    expect(await faults(page), id).toEqual([]);
  }
  await page.locator('#credits-open').click();
  await expect(page.locator('#credits')).toContainText('HYG');
  expect(await faults(page), 'credits').toEqual([]);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await sky.load('tides');
  expect(await faults(page), 'phone').toEqual([]);
  await page.locator('#menu-toggle').click();
  expect(await faults(page), 'phone menu').toEqual([]);
});

test('keyboard only: open a section, choose a scene, steer the sky, and hear what changed', async ({ sky, page }) => {
  await sky.open();
  const section = page.locator('#questions summary', { hasText: 'Black holes and extremes' });
  await section.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#questions details[open] h2')).toHaveText('Black holes and extremes');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#question')).toBeFocused();
  await expect(page.locator('#said')).toContainText(await page.locator('#question').innerText().then((t) => t.replace(/\s+/g, ' ')));
  await sky.settle();
  const yaw = () => page.evaluate(() => { const v = window.__somnium.engine.view; return v.mode === 'orbit' ? v.yaw : v.az; });
  const before = await yaw();
  // In the panel, arrows scroll the text. On the sky, they turn it.
  await page.keyboard.press('ArrowRight');
  expect(await yaw()).toBe(before);
  await page.locator('#sky').focus();
  await page.keyboard.press('ArrowRight');
  expect(await yaw()).not.toBe(before);
  await sky.load('oldest-light', 'grow');
  await expect(page.locator('#ctl-along')).toHaveAttribute('aria-valuetext', /years/);
  // A panel that is read out whenever it changes would never stop talking.
  expect(await page.locator('#card').getAttribute('aria-live')).toBeNull();
  await page.locator('#next').click();
  expect(await page.locator('#card').evaluate((c) => c.scrollTop)).toBe(0);
});

test('asked for less movement: no flights, and nothing sets off by itself', async ({ sky, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sky.open();
  await page.evaluate(() => window.__somnium.app.load('ripples'));
  expect(await page.evaluate(() => window.__somnium.engine.travelling)).toBe(false);
  await expect(page.locator('#ctl-run')).not.toBeChecked();
  await page.evaluate(() => window.__somnium.app.load('tides'));
  expect(await page.evaluate(() => window.__somnium.engine.clock.playing)).toBe(false);
  // It is still theirs to start.
  await page.locator('#play').click();
  expect(await page.evaluate(() => window.__somnium.engine.clock.playing)).toBe(true);
});

test('phones, upright and sideways: panels keep out of each other’s way and leave some sky', async ({ sky, page }) => {
  await sky.open();
  for (const [width, height] of [[390, 844], [844, 390]] as const) {
    await page.setViewportSize({ width, height });
    for (const [id, view] of [['moon-phases'], ['ice-ages', 'record'], ['pulsars'], ['black-hole']] as const) {
      await sky.load(id, view);
      const faults = await page.evaluate(() => {
        const box = (s: string) => { const e = document.querySelector<HTMLElement>(s)!; return e.hidden ? null : e.getBoundingClientRect(); };
        const named = Object.entries({ menu: box('#menu'), card: box('#card'), chart: box('#chart'), badge: box('#scale-badge'), inset: box('#inset'), time: box('#timebar') }).filter(([, r]) => r) as [string, DOMRect][];
        const out: string[] = [];
        named.forEach(([a, p], i) => {
          if (p.left < 0 || p.top < 0 || p.right > innerWidth || p.bottom > innerHeight) out.push(`${a} off the screen`);
          for (const [b, q] of named.slice(i + 1)) if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) out.push(`${a} over ${b}`);
        });
        const card = document.querySelector('#card')!;
        if (card.scrollWidth > card.clientWidth) out.push('text wider than its panel');
        return out;
      });
      expect(faults, `${id} at ${width}`).toEqual([]);
    }
  }
});
