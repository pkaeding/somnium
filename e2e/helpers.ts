import { expect, test as base, type Page } from '@playwright/test';

/** A page that fails the test on any console error, shader warning or exception. */
export const test = base.extend<{ sky: Sky }>({
  sky: async ({ page }, use) => {
    const problems: string[] = [];
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()) && !/GPU stall|software WebGL/i.test(m.text())) problems.push(m.text().slice(0, 500));
    });
    page.on('pageerror', (e) => problems.push(String(e)));
    await use(new Sky(page));
    expect(problems).toEqual([]);
  },
});
export { expect };

export class Sky {
  constructor(readonly page: Page) {}
  /** The sky is drawn at half resolution for speed. Ask for `sharp` when the test measures pixels. */
  async open(hash = '', sharp = false): Promise<void> {
    await this.page.goto(`/?now=2026-12-21T22:00:00Z&q=low&res=${sharp ? 1 : 0.5}${hash ? `#${hash}` : ''}`);
    await this.page.waitForFunction(() => !!window.__somnium);
  }
  async load(id: string, view?: string): Promise<void> {
    await this.page.evaluate(([i, v]) => {
      window.__somnium.app.load(i!, { instant: true, view: v });
      window.__somnium.engine.clock.playing = false;
    }, [id, view]);
    await this.settle();
  }
  async settle(): Promise<void> {
    await this.page.waitForFunction(() => window.__somnium.engine.settled, null, { timeout: 90_000 });
  }
  /** Move a slider the way a user's drag does. */
  async slide(id: string, value: number): Promise<void> {
    await this.page.locator(`#ctl-${id}`).evaluate((e, v) => {
      (e as HTMLInputElement).value = String(v);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
    await this.frames(3);
  }
  async frames(n: number): Promise<void> {
    const f = await this.page.evaluate(() => window.__somnium.engine.frames);
    await this.page.waitForFunction((k) => window.__somnium.engine.frames >= k, f + n);
  }
  read(id: string) { return this.page.locator(`#ctl-${id}`); }
  label(text: string) { return this.page.locator('.label:not([hidden])', { hasText: new RegExp(`^${text}$`) }); }
  ms(): Promise<number> { return this.page.evaluate(() => window.__somnium.engine.clock.ms); }
  /** Share of canvas pixels that are not black, from a real screenshot without panels or labels. Kept at `path` if given. */
  async litShare(path?: string): Promise<number> {
    const style = '.panel, #labels { visibility: hidden !important; }';
    const png = (await this.page.locator('#sky').screenshot({ style, path })).toString('base64');
    return this.page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let lit = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i]! + d[i + 1]! + d[i + 2]! > 60) lit++;
      return lit / (d.length / 4);
    }, png);
  }
}
